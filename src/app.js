const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const catalogRoutes = require('./routes/catalog.routes');
const docs = require('./docs');

const app = express();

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
app.use('/api/auth', authRoutes);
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

    console.error('Request failed:', err.name);

    res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan server.'
    });
});

module.exports = app;