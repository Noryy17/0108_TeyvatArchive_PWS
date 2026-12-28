const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');
const { sequelize } = require('../src/models');

test('Batch 9 - Swagger UI dan OpenAPI', async t => {
    assert.ok(process.env.NODE_ENV !== 'production' &&
        ['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host), 'Gunakan PostgreSQL lokal.');
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
        server.close();
        await sequelize.close();
    });
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;

    async function request(path, type, status = 200, method = 'GET') {
        const res = await fetch(base + path, { method });
        assert.equal(res.status, status, method + ' ' + path + ' mendapat ' + res.status);
        assert.ok(res.headers.get('content-type')?.includes(type), path);
        return res;
    }

    await t.test('Halaman Swagger dan aset dilayani dari server proyek', async () => {
        const page = await request('/api-docs', 'text/html');
        assert.equal(page.url, base + '/api-docs/');
        const html = await page.text();
        assert.match(html, /Teyvat Archive/);
        assert.match(html, /id="swagger-ui"/);
        assert.doesNotMatch(html, /(?:src|href)=["']https?:/);
        for (const file of ['swagger-ui.css', 'docs.css', 'tutup.js', 'moon.webp', 'swagger-ui-bundle.js',
            'swagger-ui-standalone-preset.js', 'swagger-ui-init.js', 'data-teyvat-archive.xlsx']) {
            const type = file.endsWith('.js') ? 'javascript' : file.endsWith('.css') ? 'text/css'
                : file.endsWith('.xlsx') ? 'spreadsheetml.sheet' : 'image/webp';
            const asset = await request('/api-docs/' + file, type);
            if (file === 'swagger-ui-init.js') {
                const script = await asset.text();
                assert.match(script, /\/openapi\.json/);
                assert.match(script, /"validatorUrl":\s*null/);
                assert.match(script, /"persistAuthorization":\s*false/);
            } else {
                assert.ok((await asset.arrayBuffer()).byteLength > 0);
            }
        }
    });

    const spec = await (await request('/openapi.json', 'application/json')).json();
    const ops = Object.entries(spec.paths).flatMap(([path, methods]) =>
        Object.entries(methods).map(([method, op]) => ({ path, method, op })));
    console.log(Object.keys(spec.paths).length + ' path | ' + ops.length + ' operasi | OpenAPI ' + spec.openapi);

    await t.test('Semua referensi lokal dan ID operasi unik', () => {
        assert.equal(spec.openapi, '3.0.3');
        assert.equal(spec.servers[0].url, '/');
        assert.equal(ops.length, 57);
        assert.equal(new Set(ops.map(x => x.op.operationId)).size, ops.length);
        for (const { op, path } of ops) {
            assert.ok(op.operationId && op.summary);
            assert.ok(op.responses[200] || op.responses[201]);
            const params = op.parameters.filter(p => p.in === 'path' && p.required);
            assert.deepEqual(params.map(p => p.name), path.includes('{id}') ? ['id'] : []);
            const names = op.parameters.map(p => p.name);
            if (names.includes('search')) {
                assert.equal(names.indexOf('search'), params.length, path + ': search harus paling atas');
                assert.deepEqual(names.slice(-2), ['page', 'limit'], path);
            }
        }
        for (const match of JSON.stringify(spec).matchAll(/"\$ref":"([^"]+)"/g)) {
            const target = match[1];
            assert.ok(target.startsWith('#/components/'));
            assert.ok(target.split('/').slice(1).reduce((v, k) => v?.[k], spec), target);
        }
    });

    await t.test('Skema tulis membedakan input admin dan nilai yang dikelola server', () => {
        for (const path of ['characters', 'weapons', 'artifacts', 'foods', 'regions', 'elements']) {
            const list = spec.paths['/api/' + path];
            const detail = spec.paths['/api/' + path + '/{id}'];
            for (const op of [list.post, detail.put, detail.patch]) {
                const ref = op.requestBody.content['application/json'].schema.$ref;
                const schema = spec.components.schemas[ref.split('/').pop()];
                assert.equal(schema.additionalProperties, false);
                assert.ok(!schema.properties.id && !schema.properties.source_id);
                assert.ok(op.responses[403]);
                if (op === detail.patch) assert.equal(schema.minProperties, 1);
                else assert.ok(schema.required.includes('name'));
            }
        }
    });

    await t.test('Route terproteksi mewajibkan JWT dan mengembalikan 401 tanpa token', async () => {
        assert.equal(spec.components.securitySchemes.bearerAuth.scheme, 'bearer');
        for (const { op, path, method } of ops) {
            const authRoute = path.startsWith('/api/auth/');
            const locked = authRoute ? ['/api/auth/me', '/api/auth/logout'].includes(path)
                : method !== 'get' && path !== '/api/chat';
            assert.deepEqual(op.security, locked ? [{ bearerAuth: [] }] : undefined, path);
            if (locked) {
                assert.ok(op.responses[401]);
                // Gunakan ID nonnumerik agar tidak menyentuh entri asli jika middleware berubah.
                const res = await request(path.replace('{id}', 'invalid'), 'application/json', 401,
                    method.toUpperCase());
                assert.equal((await res.json()).success, false);
            }
        }
    });

    await t.test('Semua GET publik merespons sesuai spesifikasi setelah seeding', async () => {
        const ids = {};
        for (const key of ['characters', 'weapons', 'foods', 'artifacts', 'regions', 'elements']) {
            const query = key === 'characters' ? '?source_id=10000149' : '?limit=1';
            const res = await request('/api/' + key + query, 'application/json');
            const [row] = (await res.json()).data;
            assert.ok(row, 'Katalog kosong. Jalankan npm run db:seed pada PostgreSQL lokal.');
            ids[key] = row.id;
        }
        for (const { op, path, method } of ops) {
            if (method !== 'get' || op.security) continue;
            const id = ids[path.split('/')[2]] ?? op.parameters.find(p => p.in === 'path')?.examples.contoh1.value;
            const res = await request(path.replace('{id}', String(id)), 'application/json');
            const json = await res.json();
            assert.equal(json.success, true, path);
            const properties = op.responses[200].content['application/json'].schema.properties;
            if (properties.pagination) {
                assert.ok(Array.isArray(json.data) && json.pagination, path);
            } else if (properties.data) assert.ok(json.data, path);
            if (path.endsWith('/farming')) assert.equal(json.data.name, 'Anastasya');
        }

        // Setiap contoh di Swagger harus menghasilkan data. Nomor dari PostgreSQL bisa berbeda di tiap database.
        for (const { op, path } of ops.filter(x => x.method === 'get')) {
            for (const param of op.parameters.filter(p => p.examples && !['region_id', 'element_id'].includes(p.name))) {
                if (param.in === 'path' && ids[path.split('/')[2]]) continue;
                for (const { value, summary } of Object.values(param.examples)) {
                    const url = param.in === 'path' ? path.replace('{id}', value)
                        : path + (value && '?' + new URLSearchParams({ [param.name]: value }));
                    const { data, material } = await (await request(url, 'application/json')).json();
                    assert.ok(Array.isArray(data) ? data.length : data, url + ' tidak punya hasil');
                    if (param.in === 'path') assert.ok(summary.endsWith(' = ' + (material ?? data).name), url);
                }
            }
        }
    });
});
