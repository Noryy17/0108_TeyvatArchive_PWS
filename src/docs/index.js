const express = require('express');
const path = require('node:path');
const swaggerUi = require('swagger-ui-express');
const spec = require('./openapi');

const router = express.Router();
const options = {
    customSiteTitle: 'Teyvat Archive · Swagger UI',
    customCssUrl: '/api-docs/docs.css',
    swaggerUrl: '/openapi.json',
    swaggerOptions: {
        layout: 'BaseLayout',
        deepLinking: true,
        docExpansion: 'none',
        defaultModelsExpandDepth: -1,
        displayRequestDuration: true,
        filter: true,
        persistAuthorization: false,
        validatorUrl: null
    }
};

router.get('/openapi.json', (req, res) => res.json(spec));
// On Vercel, immutable dependencies are served from public/ by the CDN.
// Absolute URLs support both /api-docs and /api-docs/ without a redirect loop.
if (process.env.VERCEL === '1') {
    const html = swaggerUi.generateHTML(null, options).replaceAll('"./', '"/api-docs/');
    router.get('/api-docs', (req, res) => res.type('html').send(html));
}

router.get('/api-docs/docs.css', (req, res) => res.sendFile(path.join(__dirname, 'docs.css')));
router.get('/api-docs/moon.webp', (req, res) =>
    res.sendFile(path.join(__dirname, '../../docs/assets/teyvat-moon.webp'))
);

router.use('/api-docs', swaggerUi.serveFiles(null, options));
router.get('/api-docs/', swaggerUi.setup(null, options));

module.exports = router;
