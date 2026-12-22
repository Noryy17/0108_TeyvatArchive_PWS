const { enemies, artifacts, domains } = require('../data/teyvat-archive-7.3.json');
const { materialsById } = require('./upgrade-costs');

const artifactNames = new Map(artifacts.map(a => [a.source_id, a.name]));
const enemiesByMaterial = new Map();

// Hanya catat relasi yang dinyatakan di snapshot. Null berarti data belum tersedia.
for (const enemy of enemies) {
    for (const id of enemy.drops?.material_ids ?? []) {
        if (!enemiesByMaterial.has(id)) enemiesByMaterial.set(id, []);
        enemiesByMaterial.get(id).push(enemy);
    }
}

function describeRewards(drops) {
    if (drops === null) return null;

    return {
        materials: drops.material_ids.map(material_id => {
            const { name, rarity, type } = materialsById.get(material_id);
            return { material_id, name, rarity, type };
        }),
        // Satu set artefak bisa muncul dalam beberapa rarity pada sumber yang sama.
        artifacts: drops.artifacts.map(({ artifact_id, rarity }) => ({
            artifact_id, name: artifactNames.get(artifact_id), rarity
        }))
    };
}

function matchingDomains({ materialId, day, region, category, search } = {}) {
    const matches = [];
    for (const { challenges, ...domain } of domains) {
        if (region && domain.region_name.toLowerCase() !== region) continue;
        if (category && domain.category.toLowerCase() !== category) continue;
        if (search && !domain.name.toLowerCase().includes(search)) continue;

        // Kedua filter harus cocok pada tantangan yang sama. Null bukan jadwal harian.
        const selected = challenges.filter(c =>
            (!day || c.days_of_week?.includes(day)) &&
            (!materialId || c.rewards.material_ids.includes(materialId))
        );
        if (selected.length) matches.push({ ...domain, challenges: selected });
    }
    return matches;
}

function domainSummary({ challenges, ...domain }) {
    return {
        ...domain,
        challenges: challenges.map(({ rewards, ...challenge }) => challenge)
    };
}

function withSources(item) {
    const materialId = item.material_id;
    const sources = enemiesByMaterial.get(materialId) ?? [];
    return {
        ...item,
        sources: materialsById.get(materialId).sources,
        domains: matchingDomains({ materialId }).map(domainSummary),
        enemies: sources.map(({ source_id, name, kind }) => ({ source_id, name, kind }))
    };
}

module.exports = { describeRewards, enemiesByMaterial, matchingDomains, domainSummary, withSources };
