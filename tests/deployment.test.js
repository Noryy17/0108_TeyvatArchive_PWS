const { test } = require('node:test');
const assert = require('node:assert/strict');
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

test('Peran aplikasi hanya untuk runtime, bukan untuk sinkronisasi tabel', () => {
    const app = { ...remote, VERCEL: '1', SUPABASE_USER: 'teyvat_app.example' };
    assert.equal(options(app).username, app.SUPABASE_USER);
    assert.throws(() => options(app, true), /SUPABASE/);
    assert.throws(() => options({ ...app, SUPABASE_USER: 'other.example' }), /SUPABASE/);
});
