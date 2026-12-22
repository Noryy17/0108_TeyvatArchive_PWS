const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');
const { sequelize, Character } = require('../src/models');
const snapshot = require('../src/data/teyvat-archive-7.3.json');

function quantity(section, id) {
    return section.materials.find(m => m.material_id === id)?.quantity;
}

test('Batch 8B - Materials & Ascension', async t => {
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
        server.close();
        await sequelize.close();
    });
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port + '/api';

    async function get(path, status = 200) {
        const response = await fetch(base + path);
        assert.equal(response.status, status, 'GET ' + path + ' mendapat ' + response.status);
        const body = await response.json();
        assert.equal(body.success, status === 200);
        return body;
    }

    await t.test('ID material unik dan semua biaya memiliki referensi', () => {
        const ids = new Set(snapshot.materials.map(m => m.source_id));
        assert.equal(ids.size, snapshot.metadata.counts.materials);
        assert.equal(ids.size, snapshot.materials.length);
        const costs = [
            ...snapshot.characters.map(c => c.ascension_costs),
            ...snapshot.skill_sets.map(s => s.level_up_costs)
        ];
        for (const table of costs) {
            for (const row of Object.values(table ?? {}).flat()) {
                assert.ok(ids.has(row.material_id), 'Material hilang: ' + row.material_id);
                assert.ok(Number.isSafeInteger(row.quantity) && row.quantity > 0);
            }
        }
    });

    await t.test('Katalog material, halaman, pencarian, tipe dan rarity', async () => {
        const list = await get('/materials?limit=2&page=2');
        assert.equal(list.pagination.total, snapshot.materials.length);
        assert.deepEqual(list.data, snapshot.materials.slice(2, 4));
        const found = await get('/materials?search=cRoWn&type=Character%20Talent%20Material&rarity=5');
        assert.ok(found.data.some(m => m.source_id === 104319));
        assert.ok(found.data.every(m => m.rarity === 5 && m.type === 'Character Talent Material'
            && m.name.toLowerCase().includes('crown')));
        assert.deepEqual((await get('/materials?search=__missing__')).data, []);
    });

    await t.test('Detail material memakai source_id dan menampilkan sumber', async () => {
        const { data } = await get('/materials/101273');
        assert.equal(data.name, 'Fairy Wormwood');
        assert.ok(data.sources.length);
        await get('/materials/2147483647', 404);
        for (const suffix of ['/abc', '?page=0', '?limit=101', '?rarity=6', '?search=%20', '?type=a&type=b']) {
            await get('/materials' + suffix, 400);
        }
    });

    const [c] = (await get('/characters?source_id=10000149')).data;
    assert.ok(c, 'Isi katalog lokal dengan npm run db:seed terlebih dahulu.');
    const path = '/characters/' + c.id + '/materials';

    await t.test('Anastasya - ascension tahap 0–6 dan satu talent level 1–10', async () => {
        const { data } = await get(path);
        assert.equal(data.id, c.id);
        assert.equal(data.name, c.name);
        assert.equal(data.available, true);
        assert.equal(data.skill_set_id, 14901);
        assert.equal(data.ascension.steps.length, 6);
        assert.equal(data.talent.steps.length, 9);
        assert.equal(data.ascension.mora, 420000);
        assert.equal(data.talent.mora, 1652500);
        assert.equal(data.total.mora, 2072500);
        assert.equal(quantity(data.total, 101273), 168);
        assert.equal(quantity(data.total, 113093), 46);
        assert.equal(quantity(data.total, 113095), 6);
        assert.equal(quantity(data.total, 112149), 24);
        assert.equal(quantity(data.total, 104319), 1);
        assert.equal(quantity(data.total, 202), undefined);
        const ids = data.total.materials.map(m => m.material_id);
        assert.equal(new Set(ids).size, ids.length);
        console.log(c.name + ' | GET /api' + path);
        console.table(data.total.materials);
        console.log('Mora | Ascension:', data.ascension.mora, '| Talent:', data.talent.mora, '| Total:', data.total.mora);
    });

    await t.test('Tiga talent hanya mengalikan biaya talent', async () => {
        const { data } = await get(path + '?talent_count=3');
        assert.equal(data.ascension.mora, 420000);
        assert.equal(data.total.mora, 5377500);
        assert.equal(quantity(data.total, 101273), 168);
        assert.equal(quantity(data.total, 104319), 3);
        assert.equal(quantity(data.total, 112149), 36);
    });

    await t.test('Rentang parsial hanya menghitung level setelah level awal', async () => {
        const { data } = await get(path + '?ascension_from=4&ascension_to=5&talent_from=8&talent_to=10&talent_count=2');
        assert.deepEqual(data.ascension.steps.map(s => s.level), [5]);
        assert.deepEqual(data.talent.steps.map(s => s.level), [9, 10]);
        assert.equal(data.total.mora, 2400000);
        assert.equal(quantity(data.total, 112151), 54);
        assert.equal(quantity(data.total, 104319), 2);
        assert.equal(quantity(data.total, 101273), 45);
    });

    await t.test('Level awal sama dengan target menghasilkan biaya nol', async () => {
        const { data } = await get(path + '?ascension_to=0&talent_to=1');
        assert.equal(data.available, true);
        assert.deepEqual(data.total, { mora: 0, materials: [] });
    });

    await t.test('400 - tolak ID, level, parameter dan set skill yang salah', async () => {
        await get('/characters/0/materials', 400);
        for (const q of ['ascension_from=-1', 'ascension_to=7', 'ascension_from=4&ascension_to=2',
            'talent_from=0', 'talent_to=11', 'talent_from=7&talent_to=6', 'talent_count=4',
            'talent_count=0', 'talent_count=1.5', 'talent_to=1&talent_to=2', 'skill_set_id=2101', 'typo=1']) {
            await get(path + '?' + q, 400);
        }
    });

    await t.test('404 - karakter tidak ditemukan', async () => {
        await get('/characters/2147483647/materials', 404);
    });

    await t.test('Simulasi karakter lokal tanpa biaya tidak menghasilkan total palsu', async t => {
        t.mock.method(Character, 'findByPk', async () => ({ id: 1, name: 'Lokal', source_id: null }));
        const { data } = await get('/characters/1/materials');
        assert.equal(data.available, false);
        assert.equal(data.total, null);
    });

    await t.test('Simulasi Traveler - pilih satu set untuk talent, tanpa menggandakan ascension', async t => {
        const traveler = snapshot.characters.find(c => c.name === 'Aether');
        t.mock.method(Character, 'findByPk', async () => ({ ...traveler, id: 1 }));
        const url = '/characters/1/materials';
        await get(url, 400);
        const skill = traveler.skill_set_ids[0];
        const { data } = await get(url + '?skill_set_id=' + skill);
        assert.equal(data.skill_set_id, skill);
        assert.equal(data.total.mora, 2072500);
        assert.equal((await get(url + '?talent_to=1')).data.total.mora, 420000);
    });
});
