const express = require('express');
const { enemies, artifacts } = require('../data/teyvat-archive-7.3.json');
const { materialsById } = require('../utils/upgrade-costs');
const { badRequest, integer, checkQuery } = require('../validators/catalog');

const router = express.Router();
const enemiesById = new Map(enemies.map(e => [e.source_id, e]));
const kinds = new Set(enemies.map(e => e.kind));
const artifactNames = new Map(artifacts.map(a => [a.source_id, a.name]));
const enemiesByMaterial = new Map();

// Hanya catat relasi yang dinyatakan di snapshot. Null berarti data belum tersedia.
for (const enemy of enemies) {
    for (const id of enemy.drops?.material_ids ?? []) {
        if (!enemiesByMaterial.has(id)) enemiesByMaterial.set(id, []);
        enemiesByMaterial.get(id).push(enemy);
    }
}

function summary({ drops, ...enemy }) {
    return { ...enemy, drops_available: drops !== null };
}

function describeDrops(drops) {
    if (drops === null) return null;

    return {
        materials: drops.material_ids.map(material_id => {
            const { name, rarity, type } = materialsById.get(material_id);
            return { material_id, name, rarity, type };
        }),
        // Satu set artefak bisa muncul dalam beberapa rarity pada musuh yang sama.
        artifacts: drops.artifacts.map(({ artifact_id, rarity }) => ({
            artifact_id, name: artifactNames.get(artifact_id), rarity
        }))
    };
}

function list(req, res) {
    const q = req.query;
    const byMaterial = req.params.id !== undefined;
    const allowed = ['page', 'limit', 'search', 'kind'];
    if (!byMaterial) allowed.push('material_id');
    checkQuery(q, allowed);

    const page = integer(q.page ?? 1, 100000);
    const limit = integer(q.limit ?? 20, 100);
    const search = q.search?.trim().toLowerCase();
    const kind = q.kind?.trim().toLowerCase();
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

router.get('/enemies', list);
router.get('/materials/:id/enemies', list);

router.get('/enemies/:id', (req, res) => {
    const enemy = enemiesById.get(integer(req.params.id));
    if (!enemy) {
        return res.status(404).json({ success: false, message: 'Musuh tidak ditemukan.' });
    }

    res.json({
        success: true,
        data: { ...summary(enemy), drops: describeDrops(enemy.drops) }
    });
});

module.exports = router;
