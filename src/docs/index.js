const express = require('express');
const path = require('node:path');
const swaggerUi = require('swagger-ui-express');
const spec = require('./openapi');

const router = express.Router();
const options = {
    customSiteTitle: 'Teyvat Archive · Swagger UI',
    customCssUrl: '/api-docs/docs.css',
    customJs: '/api-docs/tutup.js',
    swaggerUrl: '/openapi.json',
    swaggerOptions: {
        layout: 'BaseLayout',
        deepLinking: true,
        docExpansion: 'none',
        defaultModelsExpandDepth: -1,
        displayRequestDuration: true,
        tryItOutEnabled: true,
        persistAuthorization: false,
        validatorUrl: null
    }
};

router.get('/openapi.json', (req, res) => res.json(spec));
// Vercel can route asset requests to Express as well as to the CDN.
// Absolute URLs support both /api-docs and /api-docs/ without a redirect loop.
if (process.env.VERCEL === '1') {
    const html = swaggerUi.generateHTML(null, options).replaceAll('"./', '"/api-docs/');
    router.get('/api-docs', (req, res) => res.type('html').send(html));
}

// Static imports let Vercel trace the exact files into the serverless bundle.
// The set of served paths is fixed and never comes from a request parameter.
const uiAssets = [
    require.resolve('swagger-ui-dist/swagger-ui-bundle.js'),
    require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js'),
    require.resolve('swagger-ui-dist/swagger-ui.css'),
    require.resolve('swagger-ui-dist/favicon-16x16.png'),
    require.resolve('swagger-ui-dist/favicon-32x32.png')
];
for (const file of uiAssets) {
    router.get('/api-docs/' + path.basename(file), (req, res) => res.sendFile(file));
}

router.get('/api-docs/docs.css', (req, res) => res.sendFile(path.join(__dirname, 'docs.css')));
router.get('/api-docs/tutup.js', (req, res) => res.sendFile(path.join(__dirname, 'tutup.js')));
router.get('/api-docs/moon.webp', (req, res) =>
    res.sendFile(path.join(__dirname, '../../docs/assets/teyvat-moon.webp'))
);
router.get('/api-docs/data-teyvat-archive.xlsx', (req, res) =>
    res.sendFile(path.join(__dirname, '../../docs/data-teyvat-archive.xlsx'))
);

router.use('/api-docs', swaggerUi.serveFiles(null, options));
router.get('/api-docs/', swaggerUi.setup(null, options));

module.exports = router;
