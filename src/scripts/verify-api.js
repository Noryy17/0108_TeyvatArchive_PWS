const assert = require('node:assert/strict');

async function verify(base) {
    const url = new URL(base);
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol !== 'https:') {
        throw new Error('Gunakan HTTPS untuk server online.');
    }
    if (url.username || url.password) throw new Error('Gunakan URL tanpa kredensial.');
    async function check(path, type = 'json', status = 200) {
        const response = await fetch(url.origin + path, { signal: AbortSignal.timeout(20000) });
        assert.equal(response.status, status, path + ' memberi HTTP ' + response.status);
        assert.ok(response.headers.get('content-type')?.includes(type), 'Periksa tipe respons ' + path);
        console.log('PASS', status, path);
        return type === 'json' ? response.json() : response.text();
    }

    assert.equal((await check('/api/health')).status, 'online');
    assert.match(await check('/api-docs/', 'html'), /id="swagger-ui"/);
    const spec = await check('/openapi.json');
    assert.ok(spec.paths['/api/characters/{id}/farming']);
    assert.match(await check('/api-docs/swagger-ui-init.js', 'javascript'), /openapi\.json/);
    await check('/api-docs/swagger-ui-bundle.js', 'javascript');
    await check('/api-docs/swagger-ui-standalone-preset.js', 'javascript');
    await check('/api-docs/swagger-ui.css', 'css');
    await check('/api-docs/favicon-16x16.png', 'image/png');
    await check('/api-docs/favicon-32x32.png', 'image/png');
    await check('/api-docs/docs.css', 'css');
    await check('/api-docs/moon.webp', 'image/webp');
    await check('/api-docs/data-teyvat-archive.xlsx', 'spreadsheetml.sheet');
    await check('/api/auth/me', 'json', 401);

    const result = await check('/api/characters?source_id=10000149');
    const character = result.data[0];
    assert.ok(character, 'Karakter uji tidak ditemukan. Cek impor data.');
    const farming = await check('/api/characters/' + character.id + '/farming');
    assert.equal(farming.data.total.mora, 2072500);
    console.log('PASS', url.origin, character.name, farming.data.total.mora, 'Mora');
}

verify(process.argv[2] || 'http://localhost:3000').catch(err => {
    console.error('Verifikasi gagal:', err.message);
    process.exitCode = 1;
});
