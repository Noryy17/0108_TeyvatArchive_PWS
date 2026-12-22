const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');
const { sequelize, Character } = require('../src/models');
const { domains, metadata, materials, artifacts } = require('../src/data/teyvat-archive-7.3.json');

test('Batch 8D - Domains, Weekly Bosses & Farming', async t => {
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
        server.close();
        await sequelize.close();
    });
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port + '/api';

    async function get(path, status = 200) {
        const res = await fetch(base + path);
        assert.equal(res.status, status, 'GET ' + path + ' mendapat ' + res.status);
        const body = await res.json();
        assert.equal(body.success, status === 200);
        return body;
    }

    await t.test('Katalog domain lengkap dan pagination konsisten', async () => {
        const a = await get('/domains?limit=20');
        const b = await get('/domains?limit=20&page=2');
        const all = a.data.concat(b.data);
        assert.equal(a.pagination.total, metadata.counts.domains);
        assert.equal(a.pagination.totalPages, 2);
        assert.deepEqual(all.map(d => d.source_id), domains.map(d => d.source_id));
        const ids = all.flatMap(d => d.challenges.map(c => c.source_id));
        assert.equal(ids.length, metadata.counts.challenges);
        assert.equal(new Set(ids).size, ids.length);
    });

    await t.test('Hadiah material dan rarity artefak pada seluruh tantangan', async () => {
        const names = new Map(materials.map(m => [m.source_id, m.name]));
        const sets = new Map(artifacts.map(a => [a.source_id, a]));
        for (const domain of domains) {
            const { data } = await get('/domains/' + domain.source_id);
            assert.equal(data.challenges.length, domain.challenges.length);
            for (const [i, challenge] of data.challenges.entries()) {
                const { rewards, ...meta } = domain.challenges[i];
                const { rewards: actual, ...details } = challenge;
                assert.deepEqual(details, meta);
                assert.deepEqual(actual.materials.map(m => m.material_id), rewards.material_ids);
                for (const m of actual.materials) assert.equal(m.name, names.get(m.material_id));
                assert.deepEqual(actual.artifacts, rewards.artifacts.map(a => ({
                    ...a, name: sets.get(a.artifact_id).name
                })));
            }
        }
    });

    await t.test('Filter wilayah, nama dan kategori', async () => {
        const q = '/domains?region=sNeZhNaYa&search=fallen&category=Talent%20Level-Up%20Material';
        const { data } = await get(q);
        assert.deepEqual(data.map(d => d.source_id), [2074]);
        assert.equal(data[0].challenges.length, 12);
    });

    await t.test('Jadwal Indonesia dan Inggris cocok untuk tujuh hari', async () => {
        const days = { senin: 'Monday', selasa: 'Tuesday', rabu: 'Wednesday', kamis: 'Thursday',
            jumat: 'Friday', sabtu: 'Saturday', minggu: 'Sunday' };
        for (const [id, en] of Object.entries(days)) {
            const local = await get('/domains?day=' + id + '&limit=100');
            assert.deepEqual(local, await get('/domains?day=' + en + '&limit=100'));
            const rows = local.data.flatMap(d => d.challenges);
            assert.equal(rows.length, en === 'Sunday' ? 192 : 64);
            assert.ok(rows.every(c => c.days_of_week.includes(en)));
        }
    });

    await t.test('Jadwal null tetap tersedia tanpa filter hari', async () => {
        const { data } = await get('/domains?category=artifacts&limit=100');
        const rows = data.flatMap(d => d.challenges);
        assert.equal(rows.length, 96);
        assert.ok(rows.every(c => c.days_of_week === null));
        assert.deepEqual((await get('/domains?category=artifacts&day=Senin')).data, []);
    });

    await t.test('Material dan hari harus cocok pada tantangan yang sama', async () => {
        const path = '/materials/104365/domains';
        const monday = await get(path + '?day=Senin');
        assert.deepEqual(monday, await get('/domains?material_id=104365&day=Monday'));
        assert.equal(monday.material.name, 'Teachings of Charity');
        assert.deepEqual(monday.data.map(d => d.source_id), [2074]);
        assert.deepEqual(monday.data[0].challenges.map(c => c.source_id), [4691, 4692, 4693, 4694]);
        assert.deepEqual((await get(path + '?day=Selasa')).data, []);
        assert.deepEqual((await get('/materials/113095/domains')).data, []);
    });

    await t.test('Weekly boss hanya memuat musuh mingguan beserta drop', async () => {
        const weekly = await get('/weekly-bosses');
        assert.deepEqual(weekly, await get('/enemies?kind=weekly_boss'));
        assert.equal(weekly.pagination.total, metadata.counts.enemy_types.weekly_boss);
        const result = await get('/weekly-bosses?material_id=113095');
        assert.deepEqual(result.data.map(e => e.source_id), [29170101]);
        const boss = (await get('/weekly-bosses/29170101')).data;
        assert.ok(boss.drops.materials.some(m => m.material_id === 113095));
        await get('/weekly-bosses/25134601', 404);
    });

    await t.test('400 dan 404 - filter atau ID tidak valid', async () => {
        for (const path of ['/domains/abc', '/domains?day=besok', '/domains?day=Monday&day=Tuesday',
            '/domains?page=0', '/domains?limit=101', '/domains?material_id=0', '/domains?typo=1',
            '/materials/104365/domains?material_id=202', '/weekly-bosses?kind=common',
            '/weekly-bosses/0', '/characters/abc/farming', '/characters/1/farming?talent_count=4']) {
            await get(path, 400);
        }
        for (const path of ['/domains/2147483647', '/materials/2147483647/domains',
            '/weekly-bosses/2147483647', '/characters/2147483647/farming']) {
            await get(path, 404);
        }
    });

    await t.test('Farming Anastasya - biaya, domain, boss dan sumber lokal', async () => {
        const [c] = (await get('/characters?source_id=10000149')).data;
        assert.ok(c, 'Jalankan npm run db:seed pada database lokal terlebih dahulu.');
        const path = '/characters/' + c.id;
        const { data } = await get(path + '/farming');
        const costs = (await get(path + '/materials')).data;
        const rows = data.total.materials;
        assert.equal(data.total.mora, costs.total.mora);
        assert.deepEqual(rows.map(({ material_id, quantity, name }) => ({ material_id, quantity, name })),
            costs.total.materials);
        const item = id => rows.find(m => m.material_id === id);
        const book = item(104365);
        const domain = book.domains[0];
        assert.equal(domain.name, 'Relics of the Fallen Grace');
        assert.deepEqual(domain.challenges[0].days_of_week, ['Monday', 'Thursday', 'Sunday']);
        assert.equal(item(113093).enemies[0].name, 'Wavebinder');
        assert.equal(item(113095).enemies[0].kind, 'weekly_boss');
        assert.ok(item(101273).sources.length);
        console.log(data.name + ' | GET /api' + path + '/farming');
        console.table([
            { material: book.name, quantity: book.quantity, source: domain.name },
            ...[113093, 113095].map(item).map(m => ({
                material: m.name, quantity: m.quantity, source: m.enemies[0].name
            }))
        ]);
        console.log(domain.name, domain.challenges[0].days_of_week.join(', '));
        const partial = await get(path + '/farming?ascension_to=0&talent_from=9&talent_count=3');
        assert.equal(partial.data.total.mora, 2100000);
        assert.equal(partial.data.total.materials.find(m => m.material_id === 104319).quantity, 3);
        assert.ok(!partial.data.total.materials.some(m => m.material_id === 113093));
    });

    await t.test('Karakter lokal tanpa data biaya mendapat total null', async t => {
        t.mock.method(Character, 'findByPk', async () => ({ id: 1, name: 'Lokal', source_id: null }));
        const { data } = await get('/characters/1/farming');
        assert.equal(data.available, false);
        assert.equal(data.total, null);
    });
});
