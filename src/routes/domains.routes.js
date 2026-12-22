const express = require('express');
const { domains } = require('../data/teyvat-archive-7.3.json');
const { materialsById } = require('../utils/upgrade-costs');
const { describeRewards, matchingDomains, domainSummary } = require('../utils/farming');
const { badRequest, integer, checkQuery } = require('../validators/catalog');

const router = express.Router();
const days = new Map();
for (const [en, id] of [
    ['Monday', 'senin'], ['Tuesday', 'selasa'], ['Wednesday', 'rabu'],
    ['Thursday', 'kamis'], ['Friday', 'jumat'], ['Saturday', 'sabtu'], ['Sunday', 'minggu']
]) {
    days.set(en.toLowerCase(), en);
    days.set(id, en);
}

router.get(['/domains', '/materials/:id/domains'], (req, res) => {
    const q = req.query;
    const allowed = ['search', 'region', 'category', 'day', 'page', 'limit'];
    if (req.params.id === undefined) allowed.push('material_id');
    checkQuery(q, allowed);

    const day = days.get(q.day?.trim().toLowerCase());
    if (q.day && !day) throw badRequest('Nama hari tidak valid.');
    const page = integer(q.page ?? 1, 100000);
    const limit = integer(q.limit ?? 20, 100);
    const id = req.params.id ?? q.material_id;
    const materialId = id === undefined ? null : integer(id);
    const material = materialsById.get(materialId);
    if (materialId && !material) {
        return res.status(404).json({ success: false, message: 'Material tidak ditemukan.' });
    }

    const matches = matchingDomains({
        materialId,
        day,
        region: q.region?.trim().toLowerCase(),
        category: q.category?.trim().toLowerCase(),
        search: q.search?.trim().toLowerCase()
    });
    const offset = (page - 1) * limit;
    res.json({
        success: true,
        material: material && { source_id: materialId, name: material.name },
        data: matches.slice(offset, offset + limit).map(domainSummary),
        pagination: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) }
    });
});

router.get('/domains/:id', (req, res) => {
    const id = integer(req.params.id);
    const domain = domains.find(d => d.source_id === id);
    if (!domain) {
        return res.status(404).json({ success: false, message: 'Domain tidak ditemukan.' });
    }

    const challenges = domain.challenges.map(c => ({ ...c, rewards: describeRewards(c.rewards) }));
    res.json({ success: true, data: { ...domain, challenges } });
});

module.exports = router;
