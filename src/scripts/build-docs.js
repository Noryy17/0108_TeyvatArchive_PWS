// Build the same Swagger assets used locally, without loading the database or .env.
const express = require('express');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const path = require('node:path');

async function build() {
    const app = express();
    app.use(require('../docs'));
    const out = path.resolve(__dirname, '../../public/api-docs');
    const server = app.listen(0, '127.0.0.1');
    try {
        await once(server, 'listening');
        await fs.mkdir(out, { recursive: true });
        for (const file of ['swagger-ui.css', 'swagger-ui-bundle.js', 'swagger-ui-init.js',
            'swagger-ui-standalone-preset.js', 'favicon-16x16.png', 'favicon-32x32.png',
            'docs.css', 'tutup.js', 'moon.webp', 'data-teyvat-archive.xlsx']) {
            const res = await fetch('http://127.0.0.1:' + server.address().port + '/api-docs/' + file);
            if (!res.ok || res.headers.get('content-type')?.includes('text/html')) {
                throw new Error('Aset Swagger tidak tersedia: ' + file);
            }
            await fs.writeFile(path.join(out, file), Buffer.from(await res.arrayBuffer()));
        }
        console.log('10 aset Swagger siap di public/api-docs');
    } finally {
        server.close();
    }
}
build().catch(err => {
    console.error(err.message);
    process.exitCode = 1;
});
