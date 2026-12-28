const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const catalogRoutes = require('./routes/catalog.routes');
const chatRoutes = require('./routes/chat.routes');
const docs = require('./docs');
const chatPage = require('./chat');

const app = express();

// Vercel adds a sharing token to some requests. Keep it out of catalog filters.
if (process.env.VERCEL === '1') {
    app.use((req, res, next) => {
        const index = req.url.indexOf('?');
        if (index >= 0) {
            const params = new URLSearchParams(req.url.slice(index + 1));
            if (params.has('_vercel_share')) {
                params.delete('_vercel_share');
                req.url = req.url.slice(0, index) + (params.size ? '?' + params : '');
            }
        }
        next();
    });
}

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Teyvat Archive API',
        version: '1.0.0'
    });
});

app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        status: 'online'
    });
});

app.use(docs);
app.use(chatPage);
app.use('/api/auth', authRoutes);
app.use('/api', chatRoutes);
app.use('/api', catalogRoutes);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint tidak ditemukan.'
    });
});

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: 'JSON tidak valid.'
        });
    }

    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            success: false,
            message: 'Body terlalu besar.'
        });
    }

    // Log a driver error code, never SQL, query parameters or connection strings.
    const cause = err.original || err.parent || err;
    const code = /^[A-Z0-9_]{2,55}$/.test(cause.code) ? cause.code : 'UNKNOWN';
    console.error('Request failed:', err.name, code);
    if (err.name?.startsWith('SequelizeConnection') || err.name === 'SequelizeHostNotFoundError') {
        return res.status(503).json({ success: false, message: 'Database sementara tidak tersedia.' });
    }

    res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan server.'
    });
});

module.exports = app;
