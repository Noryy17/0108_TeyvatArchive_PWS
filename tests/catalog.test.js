const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const app = require('../src/app');

const {
    sequelize,
    User,
    Region,
    Element,
    Character,
    Weapon,
    Food,
    Artifact
} = require('../src/models');

test('Batch 7 - Catalog API', async t => {
    assert.ok(
        ['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host)
        && process.env.NODE_ENV !== 'production',
        'Gunakan PostgreSQL lokal'
    );

    const tag = 'test-' + randomUUID();
    const password = randomUUID();
    const emails = [];

    const tables = {
        characters: Character,
        weapons: Weapon,
        foods: Food,
        artifacts: Artifact,
        regions: Region,
        elements: Element
    };

    const server = app.listen(0, '127.0.0.1');

    // Membersihkan data sementara setelah testing
    t.after(async () => {
        server.close();

        try {
            for (const [key, model] of Object.entries(tables)) {
                await model.destroy({
                    where: { name: tag + key }
                });
            }

            await User.destroy({
                where: { email: emails }
            });
        } finally {
            await sequelize.close();
        }
    });

    await once(server, 'listening');

    const base =
        'http://127.0.0.1:' + server.address().port + '/api/';

    async function api(method, path, status, body, token) {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (token) {
            headers.Authorization = 'Bearer ' + token;
        }

        const res = await fetch(base + path, {
            method,
            headers,
            body: JSON.stringify(body)
        });

        assert.equal(
            res.status,
            status,
            method + ' ' + path + ' mendapat ' + res.status
        );

        const json = await res.json();

        assert.equal(json.success, status < 400);

        return json;
    }

    const get = (path, status = 200) =>
        api('GET', path, status);

    // Membuat akun sementara untuk pengujian
    async function login(role) {
        const email = tag + role + '@example.com';

        await api('POST', 'auth/register', 201, {
            username: 'Tester' + role,
            email,
            password
        });

        emails.push(email);

        if (role === 'admin') {
            await User.update(
                { role },
                { where: { email } }
            );
        }

        return (
            await api('POST', 'auth/login', 200, {
                email,
                password
            })
        ).data.accessToken;
    }

    // GET seluruh katalog
    for (const key of Object.keys(tables)) {
        await t.test('GET ' + key, async () => {
            const r = await get(key + '?limit=2');

            assert.equal(r.data.length, 2);
            assert.ok(r.pagination.total >= 2);
        });
    }

    // Pencarian Tsaritsa
    await t.test('Pencarian dan detail Anastasya', async () => {
        const r = await get(
            'characters?search=anastasya&rarity=5&weapon_type=bow'
        );

        const c = r.data.find(
            x => x.source_id === 10000149
        );

        assert.ok(c);
        assert.equal(c.element.name, 'Cryo');
        assert.equal(c.region.name, 'Snezhnaya');

        assert.equal(
            (await get('characters/' + c.id)).data.name,
            'Anastasya'
        );
    });

    // Pagination
    await t.test('Pagination', async () => {
        const a = await get('characters?limit=1&page=1');
        const b = await get('characters?limit=1&page=2');

        assert.notEqual(a.data[0].id, b.data[0].id);
    });

    // Validasi input
    await t.test('400 - filter dan ID salah', async () => {
        for (const q of [
            '?page=0',
            '?limit=101',
            '?rarity=6',
            '/abc'
        ]) {
            await get('characters' + q, 400);
        }
    });

    // Pengujian tanpa token
    await t.test('401 - tanpa token', async () => {
        await api('POST', 'regions', 401, {
            name: tag + 'regions'
        });
    });

    // Pengujian role user
    await t.test('403 - user biasa', async () => {
        await api(
            'POST',
            'regions',
            403,
            { name: tag + 'regions' },
            await login('user')
        );
    });

    const admin = await login('admin');

    const write = (method, path, status, body) =>
        api(method, path, status, body, admin);

    const create = async (key, fields = {}) =>
        (await write('POST', key, 201, {
            name: tag + key,
            ...fields
        })).data;

    const region = await create('regions');
    const element = await create('elements');

    await t.test('409 - region duplikat', async () => {
        await write('POST', 'regions', 409, {
            name: tag + 'regions'
        });
    });

    const region_id = region.id;
    const origin_region_id = region.id;

    const inputs = {
        characters: {
            rarity: 5,
            region_id,
            element_id: element.id,
            weapon_type: 'Bow'
        },
        weapons: {
            rarity: 4,
            origin_region_id,
            weapon_type: 'Sword'
        },
        foods: {
            rarity: 3,
            region_id
        },
        artifacts: {
            rarity: 5,
            origin_region_id
        }
    };

    // Pengujian CRUD menggunakan data sementara
    for (const [key, fields] of Object.entries(inputs)) {
        await t.test('CRUD admin - ' + key, async () => {
            const row = await create(key, fields);
            const result = await get(key + '?search=' + tag + key);
            assert.equal(result.data[0].id, row.id);
            assert.equal(result.data[0][key === 'characters' || key === 'foods'
                ? 'region_id' : 'origin_region_id'], region.id);
            const path = key + '/' + row.id;

            assert.equal(
                (await get(path)).data.name,
                tag + key
            );

            if (key === 'characters') {
                await write(
                    'DELETE',
                    'regions/' + region_id,
                    409
                );
            }

            await write('PATCH', path, 200, {
                description: 'Patch'
            });

            assert.equal(
                (await get(path)).data.description,
                'Patch'
            );

            await write('PUT', path, 200, {
                ...fields,
                name: tag + key,
                description: 'Put'
            });

            assert.equal(
                (await get(path)).data.description,
                'Put'
            );

            await write('DELETE', path, 200);

            await get(path, 404);
        });
    }

    // Setelah entri anak dihapus, wilayah dan elemen uji bisa dihapus lewat API.
    for (const [key, row] of [['elements', element], ['regions', region]]) {
        await t.test('CRUDS admin - ' + key, async () => {
            const path = key + '/' + row.id;
            const list = await get(key + '?search=' + tag + key);
            assert.equal(list.data[0].id, row.id);
            assert.equal((await get(path)).data.name, tag + key);
            await write('PATCH', path, 200, { description: 'Patch' });
            assert.equal((await get(path)).data.description, 'Patch');
            await write('PUT', path, 200, { name: tag + key });
            assert.equal((await get(path)).data.description, null);
            await write('DELETE', path, 200);
            await get(path, 404);
        });
    }

    // Pengujian logout
    await t.test('Logout menutup akses admin', async () => {
        await write('POST', 'auth/logout', 200);

        await write(
            'DELETE',
            'regions/' + region_id,
            401
        );
    });
});
