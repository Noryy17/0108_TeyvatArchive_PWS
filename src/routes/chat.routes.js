const express = require('express');
const limitChat = require('../middlewares/limitChat');
const { chat } = require('../controllers/chat.controller');

const router = express.Router();
router.post('/chat', limitChat, chat);

router.use((err, req, res, next) => {
    if (res.headersSent || ![400, 502, 503, 504].includes(err.status)) return next(err);
    res.status(err.status).json({ success: false, message: err.message });
});

module.exports = router;
