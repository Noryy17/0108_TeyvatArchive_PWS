const { test } = require('node:test');
const assert = require('node:assert/strict');
const { X509Certificate } = require('node:crypto');
const options = require('../src/config/db-options');

const remote = {
    SUPABASE_HOST: 'aws-0-example.pooler.supabase.com',
    SUPABASE_USER: 'postgres.example',
    SUPABASE_PASSWORD: 'test-only'
};

test('Deployment tidak memakai kredensial localhost ketika konfigurasi cloud kosong', () => {
    assert.throws(() => options({ VERCEL: '1', DB_HOST: 'localhost' }), /SUPABASE/);
    assert.throws(() => options({ NODE_ENV: 'production' }), /SUPABASE/);
    assert.throws(() => options({ ...remote, SUPABASE_HOST: 'localhost' }, true), /SUPABASE/);
    assert.equal(options({ DB_HOST: '127.0.0.1' }).host, '127.0.0.1');
});

test('Supabase memakai schema terpisah, TLS terverifikasi dan port sesuai tahap', () => {
    const runtime = options({ ...remote, VERCEL: '1' });
    const setup = options(remote, true);
    assert.equal(runtime.port, 6543);
    assert.equal(setup.port, 5432);
    for (const config of [runtime, setup]) {
        assert.equal(config.define.schema, 'teyvat');
        assert.equal(config.dialectOptions.ssl.rejectUnauthorized, true);
        assert.equal(config.pool.max, 2);
    }
});

test('CA Supabase dan nama host diverifikasi hanya pada koneksi cloud', () => {
    const { ssl } = options({ ...remote, VERCEL: '1' }).dialectOptions;
    const cert = new X509Certificate(ssl.ca);
    assert.equal(cert.ca, true);
    assert.equal(cert.fingerprint256,
        '80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA');
    assert.equal(ssl.servername, remote.SUPABASE_HOST);
    assert.equal(options({ DB_HOST: 'localhost' }).dialectOptions?.ssl, undefined);
});

test('Peran aplikasi hanya untuk runtime, bukan untuk sinkronisasi tabel', () => {
    const app = { ...remote, VERCEL: '1', SUPABASE_USER: 'teyvat_app.example' };
    assert.equal(options(app).username, app.SUPABASE_USER);
    assert.throws(() => options(app, true), /SUPABASE/);
    assert.throws(() => options({ ...app, SUPABASE_USER: 'other.example' }), /SUPABASE/);
});

test('Vercel mengabaikan parameter berbagi, filter asing tetap ditolak dan error database aman', async t => {
    const { once } = require('node:events');
    const { randomBytes } = require('node:crypto');
    Object.assign(process.env, remote, { VERCEL: '1', JWT_SECRET: randomBytes(48).toString('hex') });
    const app = require('../src/app');
    const { Character, sequelize } = require('../src/models');
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => { server.close(); await sequelize.close(); });
    await once(server, 'listening');
    const api = 'http://127.0.0.1:' + server.address().port + '/api/characters';
    const docs = new URL('/api-docs/', api);
    const html = await (await fetch(docs)).text();
    const assets = Array.from(html.matchAll(/(?:href|src)="(\/api-docs\/[^"]+)"/g), m => m[1]);
    assert.ok(assets.includes('/api-docs/swagger-ui-bundle.js'));
    for (const path of assets) {
        const asset = await fetch(new URL(path, docs));
        assert.equal(asset.status, 200, path);
        assert.doesNotMatch(asset.headers.get('content-type'), /html|json/);
        assert.ok((await asset.arrayBuffer()).byteLength > 0, path);
    }
    let observed;
    t.mock.method(Character, 'findAndCountAll', async ({ where }) => {
        observed = where.source_id;
        return { count: 0, rows: [] };
    });
    const result = await fetch(api + '?source_id=10000149&_vercel_share=example');
    assert.equal(result.status, 200);
    assert.equal(observed, 10000149);
    assert.equal((await fetch(api + '?unexpected=x&_vercel_share=example')).status, 400);
    assert.equal((await fetch(api + '?limit=1&limit=2&_vercel_share=example')).status, 400);
    const log = t.mock.method(console, 'error', () => {});
    t.mock.method(Character, 'findByPk', async () => {
        throw Object.assign(new Error('private'), {
            name: 'SequelizeConnectionError', original: { code: 'ECONNREFUSED', message: 'private' }
        });
    });
    const failed = await fetch(api + '/1');
    assert.equal(failed.status, 503);
    assert.doesNotMatch(await failed.text(), /private|ECONNREFUSED/);
    assert.deepEqual(log.mock.calls[0].arguments, ['Request failed:', 'SequelizeConnectionError', 'ECONNREFUSED']);
});
