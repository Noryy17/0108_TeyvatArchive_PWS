const express = require('express');
const { withSources } = require('../utils/farming');
const { Character } = require('../models');
const snapshot = require('../data/teyvat-archive-7.3.json');
const { materialsById, calculateCosts } = require('../utils/upgrade-costs');
const { badRequest, integer, checkQuery, upgradeOptions } = require('../validators/catalog');

const router = express.Router();
const characters = new Map(snapshot.characters.map(c => [c.source_id, c]));
const skillSets = new Map(snapshot.skill_sets.map(s => [s.source_id, s]));

router.get('/materials', (req, res) => {
    const q = req.query;
    checkQuery(q, ['page', 'limit', 'search', 'type', 'rarity']);
    const page = integer(q.page ?? 1, 100000);
    const limit = integer(q.limit ?? 20, 100);
    const search = q.search?.trim().toLowerCase();
    const type = q.type?.trim().toLowerCase();
    const rarity = q.rarity === undefined ? null : integer(q.rarity, 5);

    const matches = snapshot.materials.filter(m =>
        (!search || m.name.toLowerCase().includes(search)) &&
        (!type || m.type.toLowerCase() === type) &&
        (rarity === null || m.rarity === rarity)
    );
    const offset = (page - 1) * limit;
    res.json({
        success: true,
        data: matches.slice(offset, offset + limit),
        pagination: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) }
    });
});

router.get('/materials/:id', (req, res) => {
    const material = materialsById.get(integer(req.params.id));
    if (!material) {
        return res.status(404).json({ success: false, message: 'Material tidak ditemukan.' });
    }
    res.json({ success: true, data: material });
});

async function loadCosts(req, res, next) {
    const options = upgradeOptions(req.query);
    const row = await Character.findByPk(integer(req.params.id), {
        attributes: ['id', 'name', 'source_id']
    });
    if (!row) {
        return res.status(404).json({ success: false, message: 'Karakter tidak ditemukan.' });
    }

    const source = characters.get(row.source_id);
    const ids = source?.skill_set_ids ?? [];
    if (options.skillSetId !== null && !ids.includes(options.skillSetId)) {
        throw badRequest('Set skill tidak dimiliki karakter ini.');
    }
    if (ids.length > 1 && options.skillSetId === null && options.talent.from < options.talent.to) {
        throw badRequest('Pilih skill_set_id dari endpoint skill karakter.');
    }

    const id = options.skillSetId ?? (ids.length === 1 ? ids[0] : null);
    const costs = source && calculateCosts(source, skillSets.get(id), options);
    const data = { id: row.id, name: row.name, available: Boolean(costs) };
    if (!costs) {
        return res.json({
            success: true,
            data: { ...data, total: null },
            message: 'Data biaya untuk rentang ini belum tersedia.'
        });
    }

    res.locals.upgrade = { ...data, ...costs };
    next();
}

router.get('/characters/:id/materials', loadCosts, (req, res) => {
    res.json({ success: true, data: res.locals.upgrade });
});

router.get('/characters/:id/farming', loadCosts, (req, res) => {
    const { id, name, available, skill_set_id, ascension, talent, total } = res.locals.upgrade;
    res.json({
        success: true,
        data: {
            id, name, available, skill_set_id,
            ascension: { from: ascension.from, to: ascension.to },
            talent: { from: talent.from, to: talent.to, count: talent.count },
            total: { mora: total.mora, materials: total.materials.map(withSources) }
        }
    });
});

module.exports = router;
