const express = require('express');
const { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');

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

const { catalogController, skills } = require('../controllers/catalog.controller');
const materialRoutes = require('./materials.routes');
const enemyRoutes = require('./enemies.routes');
const domainRoutes = require('./domains.routes');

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

for (const [resource, model] of Object.entries(catalogs)) {
    const path = '/' + resource;
    const controller = catalogController(model);
    router.get(path, controller.list);
    router.get(path + '/:id', controller.detail);
    router.post(path, authenticate, admin, controller.create);
    router.put(path + '/:id', authenticate, admin, controller.replace);
    router.patch(path + '/:id', authenticate, admin, controller.patch);
    router.delete(path + '/:id', authenticate, admin, controller.remove);
}

router.get('/characters/:id/skills', skills);
router.use(materialRoutes);
router.use(enemyRoutes);
router.use(domainRoutes);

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
