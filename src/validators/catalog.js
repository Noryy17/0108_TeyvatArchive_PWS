function badRequest(message) {
    const error = new Error(message);
    error.status = 400;
    return error;
}

function integer(value, max = 2147483647, min = 1) {
    const number = typeof value === 'string' && /^[0-9]+$/.test(value)
        ? Number(value)
        : value;

    if (!Number.isInteger(number) || number < min || number > max) {
        throw badRequest('Parameter angka tidak valid.');
    }

    return number;
}

function checkQuery(query, allowed) {
    for (const [key, value] of Object.entries(query)) {
        if (!allowed.includes(key) || typeof value !== 'string' || !value.trim()) {
            throw badRequest('Parameter tidak valid atau berulang: ' + key);
        }
    }
}

function upgradeOptions(query) {
    checkQuery(query, [
        'ascension_from', 'ascension_to', 'talent_from', 'talent_to',
        'talent_count', 'skill_set_id'
    ]);

    const ascension = {
        from: integer(query.ascension_from ?? 0, 6, 0),
        to: integer(query.ascension_to ?? 6, 6, 0)
    };
    const talent = {
        from: integer(query.talent_from ?? 1, 10),
        to: integer(query.talent_to ?? 10, 10),
        count: integer(query.talent_count ?? 1, 3)
    };
    if (ascension.from > ascension.to || talent.from > talent.to) {
        throw badRequest('Target tidak boleh lebih rendah dari level awal.');
    }

    const skillSetId = query.skill_set_id === undefined ? null : integer(query.skill_set_id);
    return { ascension, talent, skillSetId };
}

module.exports = { badRequest, integer, checkQuery, upgradeOptions };
