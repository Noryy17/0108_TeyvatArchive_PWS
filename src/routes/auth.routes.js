const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const auth = require('../controllers/auth.controller');
const authenticate = require('../middlewares/authenticate');

router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
});

const email = () => body('email').isString().bail().trim().toLowerCase()
    .isLength({ max: 255 }).bail().isEmail();

const password = () => body('password').isString().bail().isLength({ min: 8 })
    .bail().custom(value => Buffer.byteLength(value, 'utf8') <= 72);

function validate(req, res, next) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        // Only send field names. Values could contain credentials.
        const fields = errors.array({ onlyFirstError: true }).map(error => error.path);
        return res.status(400).json({ success: false, message: 'Input tidak valid.', fields });
    }
    next();
}

router.post('/register',
    body('username').isString().bail().trim().isLength({ min: 3, max: 100 }),
    email(), password(), body('role').not().exists(), validate, auth.register
);
router.post('/login', email(), password(), validate, auth.login);
router.post('/refresh',
    body('refreshToken').isString().bail().matches(/^[a-f0-9]{64}$/),
    validate, auth.refresh
);
router.get('/me', authenticate, auth.me);
router.post('/logout', authenticate, auth.logout);

module.exports = router;
