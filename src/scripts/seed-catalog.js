const assert = require('node:assert/strict');
const { sequelize, Region, Element, Character, Weapon, Food, Artifact } = require('../models');
const d = require('../data/teyvat-archive-7.3.json');

async function seed({ cloud = false } = {}) {
    assert.equal(d.metadata.game_version, '7.3');
    if (cloud) {
        assert.equal(Character.getTableName().schema, 'teyvat');
        assert.equal(process.env.TEYVAT_SETUP, '1');
    } else {
        assert.ok(['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host)
            && process.env.NODE_ENV !== 'production', 'Gunakan PostgreSQL lokal');
    }

    for (const k of ['regions', 'elements', 'characters', 'weapons', 'foods', 'artifacts']) {
        assert.equal(d[k].length, d.metadata.counts[k], k);
    }
    // Both foreign keys are required, so leave incomplete entries in the JSON.
    const pending = d.characters.filter(c => !c.region_name || !c.element_name);
    const ready = d.characters.filter(c => c.region_name && c.element_name);
    const stats = [];

    await sequelize.transaction(async transaction => {
        const opts = { transaction };
        async function save(model, rows, key) {
            if (key === 'source_id') assert.ok(model.rawAttributes.source_id, model.name + ' perlu source_id');
            const old = await model.findAll({ ...opts, raw: true });
            const byKey = new Map(old.map(r => [r[key], r]));
            const seen = new Set();
            let added = 0, changed = 0;

            for (const row of rows) {
                const id = row[key];
                assert.ok(id && !seen.has(id), model.name + ' ID invalid: ' + id);
                seen.add(id);
                const prev = byKey.get(id);
                if (!prev && key === 'source_id' && old.some(r => r.source_id == null && r.name === row.name)) {
                    throw new Error('Periksa entri lokal tanpa source_id: ' + model.name + ' ' + row.name);
                }
                if (!prev) {
                    await model.create(row, opts);
                    added++;
                } else if (Object.keys(row).some(k => row[k] !== prev[k])) {
                    await model.update(row, { ...opts, where: { id: prev.id } });
                    changed++;
                }
            }
            stats.push({ table: model.tableName, added, changed, total: await model.count(opts) });
        }

        await save(Region, d.regions, 'name');
        await save(Element, d.elements, 'name');
        const ids = async model => new Map((await model.findAll(opts)).map(r => [r.name, r.id]));
        const regions = await ids(Region);
        const elements = await ids(Element);

        for (const c of ready) {
            assert.ok(regions.has(c.region_name) && elements.has(c.element_name), c.name);
        }
        // Existing databases created with db:sync also need the unique source ID.
        for (const model of [Character, Weapon, Food, Artifact]) {
            const table = sequelize.getQueryInterface().queryGenerator.quoteTable(model.getTableName());
            await sequelize.query(
                'ALTER TABLE ' + table + ' ADD COLUMN IF NOT EXISTS source_id INTEGER UNIQUE',
                opts
            );
        }

        const base = r => ({ source_id: r.source_id, name: r.name, rarity: r.rarity });
        await save(Character, ready.map(c => ({
            ...base(c), weapon_type: c.weapon_type,
            region_id: regions.get(c.region_name), element_id: elements.get(c.element_name)
        })), 'source_id');
        await save(Weapon, d.weapons.map(w => ({
            ...base(w), weapon_type: w.weapon_type, description: w.description
        })), 'source_id');
        await save(Food, d.foods.map(f => ({
            ...base(f), description: f.description
        })), 'source_id');
        await save(Artifact, d.artifacts.map(a => ({
            ...base(a), two_piece_effect: a.two_piece_effect ?? null,
            four_piece_effect: a.four_piece_effect ?? null,
            domain_location: a.domain_location ?? null
        })), 'source_id');

        const tsaritsa = await Character.findOne({ ...opts, where: { source_id: 10000149 } });
        assert.equal(tsaritsa?.name, 'Anastasya');
    });
    console.log('Teyvat Archive 7.3 - PostgreSQL');
    console.table(stats);
    console.log('Pending:', pending.map(c => c.name).join(', '));
    console.log('PASS - Anastasya ditemukan di PostgreSQL');
}

module.exports = seed;

if (require.main === module) seed().catch(err => {
    console.error('Seed gagal:', err.message);
    process.exitCode = 1;
}).finally(() => sequelize.close());
