const express = require('express');
const path = require('node:path');

const router = express.Router();
router.get('/chat', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
router.get('/chat/chat.css', (req, res) => res.sendFile(path.join(__dirname, 'chat.css')));
router.get('/chat/chat.js', (req, res) => res.sendFile(path.join(__dirname, 'chat.js')));

module.exports = router;
