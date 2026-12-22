const snapshot = require('../data/teyvat-archive-7.3.json');

const MORA_ID = 202;
const materialsById = new Map(snapshot.materials.map(m => [m.source_id, m]));

// Pisahkan Mora supaya klien tidak menjumlahkannya dua kali.
function summarize(rows) {
    const totals = new Map();
    for (const { material_id, quantity } of rows) {
        totals.set(material_id, (totals.get(material_id) ?? 0) + quantity);
    }

    const mora = totals.get(MORA_ID) ?? 0;
    totals.delete(MORA_ID);
    const materials = Array.from(totals, ([material_id, quantity]) => ({
        material_id,
        name: materialsById.get(material_id).name,
        quantity
    }));
    return { mora, materials };
}

// Biaya pada level N adalah biaya untuk mencapai N dari N-1.
function stepsFor(costs, { from, to, count = 1 }) {
    const steps = [];
    for (let level = from + 1; level <= to; level++) {
        const rows = costs?.[level];
        if (!rows?.length) return null;
        steps.push({
            level,
            rows: rows.map(({ material_id, quantity }) => ({
                material_id, quantity: quantity * count
            }))
        });
    }
    return steps;
}

function section(range, steps) {
    return {
        ...range,
        steps: steps.map(({ level, rows }) => ({ level, ...summarize(rows) })),
        ...summarize(steps.flatMap(step => step.rows))
    };
}

function calculateCosts(character, skill, options) {
    const ascension = stepsFor(character.ascension_costs, options.ascension);
    const talent = stepsFor(skill?.level_up_costs, options.talent);
    if (!ascension || !talent) return null;

    return {
        skill_set_id: skill?.source_id ?? null,
        ascension: section(options.ascension, ascension),
        talent: section(options.talent, talent),
        total: summarize([...ascension, ...talent].flatMap(step => step.rows))
    };
}

module.exports = { materialsById, calculateCosts };
