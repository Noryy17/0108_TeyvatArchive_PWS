const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { once } = require('node:events');
const bcrypt = require('bcrypt');
const express = require('express');
const app = require('../src/app');
const { User, RefreshToken, sequelize } = require('../src/models');
const authenticate = require('../src/middlewares/authenticate');
const authorizeRole = require('../src/middlewares/authorizeRole');
const { hashToken } = require('../src/utils/token');

test('Teyvat Archive - Batch 5 / PostgreSQL', async t => {
    if (process.env.NODE_ENV === 'production' ||
        !['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host)) {
        throw new Error('Gunakan database pengembangan lokal untuk pengujian ini.');
    }
    const email = 'test-' + randomUUID() + '@example.com';
    const password = randomBytes(20).toString('hex');
    const input = { username: 'Traveler', email, password };
    const credentials = { email, password };

    // This route exists only on the temporary test server.
    const harness = express();
    harness.get('/test/admin', authenticate, authorizeRole('admin'),
        (req, res) => res.json({ success: true }));
    harness.use(app);
    const server = harness.listen(0, '127.0.0.1');
    let id, tokens, rotated;
    t.after(async () => {
        server.close();
        try {
            if (id) await User.destroy({ where: { id, email } });
        } finally {
            await sequelize.close();
        }
    });
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    async function request(method, path, status, data, token) {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = 'Bearer ' + token;
        const response = await fetch(base + path, {
            method, headers, body: typeof data === 'string' ? data : JSON.stringify(data)
        });
        assert.equal(response.status, status, method + ' ' + path + ' expected ' + status + ', got ' + response.status);
        const text = await response.text();
        assert.ok(!text.includes(password) && !text.includes('password_hash') && !text.includes('token_hash'));
        const result = JSON.parse(text);
        assert.equal(result.success, status < 400);
        return result.data;
    }
    const post = (path, status, data, token) => request('POST', '/api/auth/' + path, status, data, token);
    const me = (status, token) => request('GET', '/api/auth/me', status, undefined, token);

    await sequelize.authenticate();
    // Prepare only the two tables used by this suite on the local database.
    await User.sync();
    await RefreshToken.sync();
    await t.test('GET / dan /api/health tetap 200', async () => {
        await request('GET', '/', 200);
        await request('GET', '/api/health', 200);
    });
    await t.test('400 - tolak JSON rusak, input kosong dan password lebih dari 72 byte', async () => {
        await post('register', 400, '{');
        await post('register', 400, {});
        await post('register', 400, { ...input, password: 'あ'.repeat(25) });
        await post('login', 400, { email: 'invalid', password });
        await post('refresh', 400, {});
    });
    await t.test('400 - pendaftaran tidak boleh memilih role admin', async () => {
        await post('register', 400, { ...input, role: 'admin' });
    });
    await t.test('201 - register user dan cek hash password di PostgreSQL', async t => {
        let fields;
        User.beforeCreate('captureRegistrationFields', (_, options) => {
            fields = [...options.fields];
        });
        t.after(() => User.removeHook('beforeCreate', 'captureRegistrationFields'));
        const user = await post('register', 201, { ...input, id: -99 });
        id = user.id;
        assert.ok(!fields.includes('id'), 'INSERT tidak boleh meminta hak tulis kolom id');
        assert.ok(id > 0);
        assert.equal(user.role, 'user');
        const row = await User.findByPk(id);
        assert.ok(await bcrypt.compare(password, row.password_hash));
    });
    await t.test('409 - email duplikat meski kapitalisasi berbeda', async () => {
        await post('register', 409, { ...input, email: email.toUpperCase() });
    });
    await t.test('401 - password salah atau akun tidak ditemukan', async () => {
        await post('login', 401, { email, password: 'wrong-password' });
        await post('login', 401, { email: randomUUID() + '@example.com', password });
    });
    await t.test('200 - login dan cek hash refresh token', async () => {
        tokens = await post('login', 200, credentials);
        assert.equal(tokens.user.id, id);
        assert.ok(tokens.accessToken && tokens.refreshToken);
        assert.ok(await RefreshToken.findOne({
            where: { user_id: id, token_hash: hashToken(tokens.refreshToken) }
        }));
    });
    await t.test('401 - tanpa Bearer atau token rusak', async () => {
        await me(401);
        await me(401, 'not-a-valid-token');
    });
    await t.test('200 - profil terhubung ke akun yang login', async () => {
        const user = await me(200, tokens.accessToken);
        assert.equal(user.id, id);
        assert.equal(user.email, email);
    });
    await t.test('403 - role user ditolak pada route admin khusus tes', async () => {
        await request('GET', '/test/admin', 403, undefined, tokens.accessToken);
    });
    await t.test('200 dan 401 - dua refresh bersamaan hanya berhasil sekali', async () => {
        async function refreshOnce() {
            const r = await fetch(base + '/api/auth/refresh', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken: tokens.refreshToken })
            });
            if (r.ok) rotated = (await r.json()).data;
            else await r.text();
            return r.status;
        }
        const statuses = await Promise.all([refreshOnce(), refreshOnce()]);
        assert.deepEqual(statuses.sort(), [200, 401]);
        assert.ok(rotated.refreshToken !== tokens.refreshToken);
        await me(401, tokens.accessToken);
        await me(200, rotated.accessToken);
    });
    await t.test('200 lalu 401 - logout menutup sesi dan kedua token', async () => {
        await post('logout', 200, undefined, rotated.accessToken);
        await me(401, rotated.accessToken);
        await post('refresh', 401, { refreshToken: rotated.refreshToken });
    });
    await t.test('401 - sesi kedaluwarsa ditolak', async () => {
        const other = await post('login', 200, credentials);
        await RefreshToken.update({ expires_at: new Date(0) }, {
            where: { user_id: id, token_hash: hashToken(other.refreshToken) }
        });
        await me(401, other.accessToken);
        await post('refresh', 401, { refreshToken: other.refreshToken });
    });
});
