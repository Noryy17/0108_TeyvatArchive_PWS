const express = require('express');
const { describeRewards, enemiesByMaterial } = require('../utils/farming');
const { enemies } = require('../data/teyvat-archive-7.3.json');
const { materialsById } = require('../utils/upgrade-costs');
const { badRequest, integer, checkQuery } = require('../validators/catalog');

const router = express.Router();
const enemiesById = new Map(enemies.map(e => [e.source_id, e]));
const kinds = new Set(enemies.map(e => e.kind));

function summary({ drops, ...enemy }) {
    return { ...enemy, drops_available: drops !== null };
}

function list(req, res, weeklyOnly = false) {
    const q = req.query;
    const byMaterial = req.params.id !== undefined;
    const allowed = ['page', 'limit', 'search'];
    if (!weeklyOnly) allowed.push('kind');
    if (!byMaterial) allowed.push('material_id');
    checkQuery(q, allowed);

    const page = integer(q.page ?? 1, 100000);
    const limit = integer(q.limit ?? 20, 100);
    const search = q.search?.trim().toLowerCase();
    const kind = weeklyOnly ? 'weekly_boss' : q.kind?.trim().toLowerCase();
    if (kind && !kinds.has(kind)) throw badRequest('Jenis musuh tidak valid.');

    const id = req.params.id ?? q.material_id;
    let pool = enemies;
    let material;
    if (id !== undefined) {
        const materialId = integer(id);
        const item = materialsById.get(materialId);
        if (!item) {
            return res.status(404).json({ success: false, message: 'Material tidak ditemukan.' });
        }
        material = { source_id: item.source_id, name: item.name };
        pool = enemiesByMaterial.get(materialId) ?? [];
    }

    const matches = pool.filter(e =>
        (!kind || e.kind === kind) && (!search || e.name.toLowerCase().includes(search))
    );
    const offset = (page - 1) * limit;
    res.json({
        success: true,
        material,
        data: matches.slice(offset, offset + limit).map(summary),
        pagination: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) }
    });
}

function detail(req, res, weeklyOnly = false) {
    const enemy = enemiesById.get(integer(req.params.id));
    if (!enemy || (weeklyOnly && enemy.kind !== 'weekly_boss')) {
        return res.status(404).json({ success: false, message: 'Musuh tidak ditemukan.' });
    }

    res.json({
        success: true,
        data: { ...summary(enemy), drops: describeRewards(enemy.drops) }
    });
}

router.get(['/enemies', '/materials/:id/enemies'], (req, res) => list(req, res));
router.get('/enemies/:id', (req, res) => detail(req, res));
router.get('/weekly-bosses', (req, res) => list(req, res, true));
router.get('/weekly-bosses/:id', (req, res) => detail(req, res, true));

module.exports = router;
