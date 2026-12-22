const express = require('express');
const { Op, ValidationError, UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');

const {
    Character,
    Weapon,
    Food,
    Artifact,
    Region,
    Element
} = require('../models');

const authenticate = require('../middlewares/authenticate');
const authorizeRole = require('../middlewares/authorizeRole');

const router = express.Router();
const admin = authorizeRole('admin');

const catalogs = {
    characters: Character,
    weapons: Weapon,
    foods: Food,
    artifacts: Artifact,
    regions: Region,
    elements: Element
};

const weaponTypes = [
    'Sword',
    'Claymore',
    'Polearm',
    'Bow',
    'Catalyst'
];

function badRequest(message) {
    const error = new Error(message);
    error.status = 400;
    return error;
}

function integer(value, max = 2147483647) {
    const number = typeof value === 'string' && /^[0-9]+$/.test(value)
        ? Number(value)
        : value;

    if (!Number.isInteger(number) || number < 1 || number > max) {
        throw badRequest('Parameter angka tidak valid.');
    }

    return number;
}

function weaponType(value) {
    if (typeof value !== 'string') {
        throw badRequest('Weapon type tidak valid.');
    }

    const result = weaponTypes.find(
        item => item.toLowerCase() === value.trim().toLowerCase()
    );

    if (!result) {
        throw badRequest('Weapon type tidak valid.');
    }

    return result;
}

function writableFields(model) {
    const restricted = [
        'id',
        'source_id',
        'createdAt',
        'updatedAt',
        'deletedAt'
    ];

    return Object.keys(model.rawAttributes)
        .filter(key => !restricted.includes(key));
}

async function validateBody(model, body, full = true) {
    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        !Object.keys(body).length
    ) {
        throw badRequest('Body JSON wajib diisi.');
    }

    const allowed = writableFields(model);
    const data = {};

    for (const key of Object.keys(body)) {
        if (!allowed.includes(key)) {
            throw badRequest('Field tidak diizinkan: ' + key);
        }
    }

    for (const key of allowed) {
        const field = model.rawAttributes[key];
        const value = body[key];

        if (value === undefined) {
            if (full && field.allowNull === false && field.defaultValue === undefined) {
                throw badRequest(key + ' wajib diisi.');
            }

            if (full) {
                data[key] = field.defaultValue ?? null;
            }

            continue;
        }

        if (value === null) {
            if (field.allowNull === false) {
                throw badRequest(key + ' tidak boleh kosong.');
            }

            data[key] = null;
        } else if (key === 'rarity') {
            data[key] = integer(value, 5);
        } else if (['region_id', 'origin_region_id', 'element_id'].includes(key)) {
            const id = integer(value);
            const parent = key === 'element_id' ? Element : Region;

            if (!await parent.findByPk(id)) {
                throw badRequest(key + ' tidak ditemukan.');
            }

            data[key] = id;
        } else if (key === 'weapon_type') {
            data[key] = weaponType(value);
        } else if (key === 'is_playable') {
            if (typeof value !== 'boolean') {
                throw badRequest(key + ' harus berupa boolean.');
            }

            data[key] = value;
        } else {
            const max = field.type.options?.length || 10000;

            if (
                typeof value !== 'string' ||
                !value.trim() ||
                value.length > max ||
                /\u0000/.test(value)
            ) {
                throw badRequest(key + ' tidak valid.');
            }

            if (key === 'image_url') {
                try {
                    const url = new URL(value);

                    if (!['http:', 'https:'].includes(url.protocol)) {
                        throw new Error();
                    }
                } catch {
                    throw badRequest('URL gambar tidak valid.');
                }
            }

            data[key] = value.trim();
        }
    }

    return data;
}

for (const [resource, model] of Object.entries(catalogs)) {
    const path = '/' + resource;

    const include = Object.entries(model.associations)
        .filter(([, relation]) => relation.associationType === 'BelongsTo')
        .map(([association]) => ({
            association,
            attributes: ['id', 'name']
        }));

    const missing = res => res.status(404).json({
        success: false,
        message: 'Data tidak ditemukan.'
    });

    // GET ALL + PAGINATION + SEARCH + FILTER
    router.get(path, async (req, res) => {
        const page = integer(req.query.page ?? '1', 100000);
        const limit = integer(req.query.limit ?? '20', 100);
        const where = {};

        if (req.query.search !== undefined) {
            if (
                typeof req.query.search !== 'string' ||
                !req.query.search.trim() ||
                req.query.search.length > 100
            ) {
                throw badRequest('Search tidak valid.');
            }

            const search = req.query.search
                .trim()
                .replace(/[\\%_]/g, '\\$&');

            where.name = {
                [Op.iLike]: '%' + search + '%'
            };
        }

        const filters = [
            'rarity',
            'region_id',
            'element_id',
            'origin_region_id',
            'source_id',
            'weapon_type'
        ];

        for (const key of Object.keys(req.query)) {
            if (['page', 'limit', 'search'].includes(key)) {
                continue;
            }

            if (!filters.includes(key) || !model.rawAttributes[key]) {
                throw badRequest('Filter tidak valid: ' + key);
            }

            where[key] = key === 'weapon_type'
                ? weaponType(req.query[key])
                : integer(req.query[key], key === 'rarity' ? 5 : 2147483647);
        }

        const { count, rows } = await model.findAndCountAll({
            where,
            include,
            limit,
            offset: (page - 1) * limit,
            order: [['id', 'ASC']]
        });

        res.json({
            success: true,
            data: rows,
            pagination: {
                page,
                limit,
                total: count,
                totalPages: Math.ceil(count / limit)
            }
        });
    });

    // GET BY ID
    router.get(path + '/:id', async (req, res) => {
        const row = await model.findByPk(
            integer(req.params.id),
            { include }
        );

        if (!row) return missing(res);

        res.json({
            success: true,
            data: row
        });
    });

    // CREATE — ADMIN
    router.post(path, authenticate, admin, async (req, res) => {
        const data = await validateBody(model, req.body);
        const row = await model.create(data);

        res.status(201).json({
            success: true,
            data: await model.findByPk(row.id, { include })
        });
    });

    // UPDATE — ADMIN
    const update = full => async (req, res) => {
        const row = await model.findByPk(
            integer(req.params.id)
        );

        if (!row) return missing(res);

        const data = await validateBody(model, req.body, full);

        await row.update(data);

        res.json({
            success: true,
            data: await model.findByPk(row.id, { include })
        });
    };

    router.put(path + '/:id', authenticate, admin, update(true));
    router.patch(path + '/:id', authenticate, admin, update(false));

    // DELETE — ADMIN
    router.delete(path + '/:id', authenticate, admin, async (req, res) => {
        const row = await model.findByPk(
            integer(req.params.id)
        );

        if (!row) return missing(res);

        const characterKey = model === Region ? 'region_id' : model === Element ? 'element_id' : null;
        if (characterKey && await Character.findOne({ where: { [characterKey]: row.id }, attributes: ['id'] })) {
            return res.status(409).json({ success: false, message: 'Data masih digunakan oleh karakter.' });
        }

        await row.destroy();

        res.json({
            success: true,
            message: 'Data berhasil dihapus.'
        });
    });
}

// Skill dan konstelasi mengikuti source_id, bukan nama atau ID lokal.
const snapshot = require('../data/teyvat-archive-7.3.json');
const skillIdsByCharacter = new Map(
    snapshot.characters.map(c => [c.source_id, c.skill_set_ids])
);
const skillsById = new Map(
    snapshot.skill_sets.map(({ source_id, element_name, skills, constellations }) => [
        source_id, { source_id, element_name, skills, constellations }
    ])
);

router.get('/characters/:id/skills', async (req, res) => {
    const character = await Character.findByPk(integer(req.params.id), {
        attributes: ['id', 'name', 'source_id']
    });

    if (!character) {
        return res.status(404).json({
            success: false,
            message: 'Karakter tidak ditemukan.'
        });
    }

    const ids = skillIdsByCharacter.get(character.source_id) ?? [];
    const sets = ids.map(id => skillsById.get(id)).filter(Boolean);

    res.json({
        success: true,
        data: {
            id: character.id,
            name: character.name,
            skill_sets: sets
        }
    });
});

// ERROR HANDLING
router.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err.status === 400) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    if (err instanceof UniqueConstraintError) {
        return res.status(409).json({
            success: false,
            message: 'Data sudah tersedia.'
        });
    }

    if (err instanceof ForeignKeyConstraintError) {
        return res.status(409).json({
            success: false,
            message: 'Data masih digunakan atau relasi tidak valid.'
        });
    }

    if (err instanceof ValidationError) {
        return res.status(400).json({
            success: false,
            message: 'Data tidak valid.'
        });
    }

    next(err);
});

module.exports = router;