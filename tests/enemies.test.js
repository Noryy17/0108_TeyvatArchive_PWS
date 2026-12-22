const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');
const { sequelize } = require('../src/models');
const { enemies, materials, artifacts, metadata } = require('../src/data/teyvat-archive-7.3.json');

test('Batch 8C - Enemies & Drops', async t => {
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

    await t.test('Semua ID, material dan rarity artefak cocok dengan snapshot', () => {
        const ids = new Set(materials.map(m => m.source_id));
        const sets = new Map(artifacts.map(a => [a.source_id, a.rarities]));
        assert.equal(new Set(enemies.map(e => e.source_id)).size, enemies.length);
        assert.equal(enemies.length, metadata.counts.enemies);
        for (const { name, drops } of enemies) {
            if (drops === null) continue;
            assert.equal(new Set(drops.material_ids).size, drops.material_ids.length, name);
            for (const id of drops.material_ids) assert.ok(ids.has(id), name + ' material ' + id);
            for (const { artifact_id, rarity } of drops.artifacts) {
                assert.ok(sets.get(artifact_id)?.includes(rarity), name + ' artifact ' + artifact_id);
            }
        }
    });

    await t.test('Katalog lengkap dan urutan halaman konsisten', async () => {
        const result = [];
        for (let page = 1; page <= Math.ceil(enemies.length / 100); page++) {
            const { pagination, data } = await get('/enemies?limit=100&page=' + page);
            assert.equal(pagination.total, enemies.length);
            assert.equal(pagination.page, page);
            assert.ok(data.length <= 100);
            result.push(...data);
        }
        assert.deepEqual(result.map(e => e.source_id), enemies.map(e => e.source_id));
        assert.equal(result.filter(e => !e.drops_available).length, 31);
        assert.deepEqual((await get('/enemies?page=10000')).data, []);
    });

    await t.test('Filter common, elite, world_boss dan weekly_boss', async () => {
        for (const [kind, count] of Object.entries(metadata.counts.enemy_types)) {
            const { data, pagination } = await get('/enemies?kind=' + kind);
            assert.equal(pagination.total, count);
            assert.ok(data.every(e => e.kind === kind));
        }
        const result = await get('/enemies?search=WaVeBiNdEr&kind=world_boss');
        assert.deepEqual(result.data.map(e => e.source_id), [25134601]);
        assert.deepEqual((await get('/enemies?search=wavebinder&kind=elite')).data, []);
    });

    await t.test('Wavebinder - material dan artefak per rarity', async () => {
        const { data } = await get('/enemies/25134601');
        assert.equal(data.name, 'Wavebinder');
        assert.equal(data.drops_available, true);
        const anchor = data.drops.materials.find(m => m.material_id === 113093);
        assert.equal(anchor.name, 'Shattered Stability Anchor');
        const set = data.drops.artifacts.filter(a => a.artifact_id === 15001);
        assert.deepEqual(set.map(a => a.rarity).sort(), [4, 5]);
        assert.ok(set.every(a => a.name === "Gladiator's Finale"));
    });

    await t.test('Data drop yang belum tersedia berbeda dari daftar artefak kosong', async () => {
        const missing = (await get('/enemies/26260801')).data;
        assert.equal(missing.drops_available, false);
        assert.equal(missing.drops, null);
        const known = (await get('/enemies/21030301')).data;
        assert.equal(known.drops_available, true);
        assert.ok(known.drops.materials.length);
        assert.deepEqual(known.drops.artifacts, []);
    });

    await t.test('Sumber material ascension dan talent Anastasya', async () => {
        const rows = [];
        for (const [id, kind, enemy] of [
            [113093, 'world_boss', 'Wavebinder'],
            [113095, 'weekly_boss', 'Matrix of Eternally Transcendent Algorithms']
        ]) {
            const path = '/materials/' + id + '/enemies';
            const result = await get(path);
            assert.equal(result.material.source_id, id);
            assert.equal(result.pagination.total, 1);
            assert.equal(result.data[0].name, enemy);
            assert.equal(result.data[0].kind, kind);
            const detail = await get('/enemies/' + result.data[0].source_id);
            assert.ok(detail.data.drops.materials.some(m => m.material_id === id));
            rows.push({ material: result.material.name, enemy, kind });
        }
        console.table(rows);
    });

    await t.test('Beberapa sumber, pagination dan filter material memberikan hasil yang sama', async () => {
        const a = await get('/materials/112149/enemies?limit=2&page=2');
        const b = await get('/enemies?material_id=112149&limit=2&page=2');
        assert.deepEqual(a, b);
        assert.equal(a.pagination.total, 4);
        assert.equal(a.data.length, 2);
        const first = await get('/materials/112149/enemies?limit=2');
        assert.equal(new Set([...first.data, ...a.data].map(e => e.source_id)).size, 4);
        const filtered = await get('/materials/112149/enemies?search=horned&kind=common');
        assert.equal(filtered.pagination.total, 1);
        assert.equal(filtered.data[0].name, 'Chimeric Horned Bear');
    });

    await t.test('Material yang ada tanpa drop tercatat mendapat daftar kosong', async () => {
        const { material, data, pagination } = await get('/materials/101273/enemies');
        assert.equal(material.name, 'Fairy Wormwood');
        assert.deepEqual(data, []);
        assert.equal(pagination.total, 0);
    });

    await t.test('400 - ID, filter atau pagination tidak valid', async () => {
        for (const suffix of ['/0', '/abc', '/2147483648', '?material_id=-1', '?kind=unknown',
            '?kind=elite&kind=common', '?search=%20', '?page=0', '?limit=101', '?typo=1']) {
            await get('/enemies' + suffix, 400);
        }
        await get('/materials/abc/enemies', 400);
        await get('/materials/112149/enemies?material_id=202', 400);
    });

    await t.test('404 - musuh atau material tidak ditemukan', async () => {
        await get('/enemies/2147483647', 404);
        await get('/materials/2147483647/enemies', 404);
        await get('/enemies?material_id=2147483647', 404);
    });
});
