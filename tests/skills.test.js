const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');
const { sequelize, Character } = require('../src/models');
const snapshot = require('../src/data/teyvat-archive-7.3.json');

test('Batch 8A - Character Skills', async t => {
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
        server.close();
        await sequelize.close();
    });
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port + '/api/characters';

    async function get(path, status) {
        const response = await fetch(base + path);
        assert.equal(response.status, status, 'GET ' + path + ' mendapat ' + response.status);
        const body = await response.json();
        assert.equal(body.success, status === 200);
        return body.data;
    }

    await t.test('Semua referensi skill di snapshot tersedia', () => {
        const ids = new Set(snapshot.skill_sets.map(s => s.source_id));
        assert.equal(ids.size, snapshot.skill_sets.length);
        for (const c of snapshot.characters) {
            for (const id of c.skill_set_ids) {
                assert.ok(ids.has(id), c.name + ' kehilangan set skill ' + id);
            }
        }
    });

    await t.test('200 - Anastasya, skill Cryo dan konstelasi C1–C6', async () => {
        const [character] = await get('?source_id=10000149', 200);
        assert.ok(character, 'Jalankan npm run db:seed pada database lokal terlebih dahulu.');
        const data = await get('/' + character.id + '/skills', 200);
        assert.equal(data.id, character.id);
        assert.equal(data.name, 'Anastasya');
        assert.equal(data.skill_sets.length, 1);
        const [set] = data.skill_sets;
        assert.equal(set.source_id, 14901);
        assert.equal(set.element_name, 'Cryo');
        assert.equal(set.skills.elemental_burst, 'To the New World');
        assert.deepEqual(Object.keys(set.constellations).sort(), ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']);
        console.log(data.name + ' | ' + set.element_name + ' | GET /api/characters/' + data.id + '/skills');
        console.table(set.skills);
        console.table(set.constellations);
    });

    await t.test('400 - ID tidak valid', async () => {
        for (const id of ['abc', '0', '-1', '2147483648']) {
            await get('/' + id + '/skills', 400);
        }
    });

    await t.test('404 - karakter tidak ditemukan', async () => {
        await get('/2147483647/skills', 404);
    });

    // Dua skenario ini memakai baris simulasi agar database lokal tidak berubah.
    await t.test('200 - karakter lokal tanpa source_id mendapat daftar kosong', async t => {
        t.mock.method(Character, 'findByPk', async () => ({
            id: 1, name: 'Lokal', source_id: null
        }));
        const data = await get('/1/skills', 200);
        assert.deepEqual(data.skill_sets, []);
    });

    await t.test('200 - urutan beberapa set skill mengikuti snapshot', async t => {
        const traveler = snapshot.characters.find(c => c.name === 'Aether');
        assert.ok(traveler.skill_set_ids.length > 1);
        t.mock.method(Character, 'findByPk', async () => ({
            id: 2, name: traveler.name, source_id: traveler.source_id
        }));
        const data = await get('/2/skills', 200);
        assert.deepEqual(data.skill_sets.map(s => s.source_id), traveler.skill_set_ids);
    });
});
