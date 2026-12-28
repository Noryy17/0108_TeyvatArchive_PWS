// Build the same Swagger and chatbot assets used locally, without loading the database or .env.
const express = require('express');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const path = require('node:path');

async function build() {
    const app = express();
    app.use(require('../docs'));
    app.use(require('../chat'));
    const out = path.resolve(__dirname, '../../public');
    const server = app.listen(0, '127.0.0.1');
    try {
        await once(server, 'listening');
        const files = ['swagger-ui.css', 'swagger-ui-bundle.js', 'swagger-ui-init.js',
            'swagger-ui-standalone-preset.js', 'favicon-16x16.png', 'favicon-32x32.png',
            'docs.css', 'tutup.js', 'moon.webp', 'data-teyvat-archive.xlsx'].map(file => 'api-docs/' + file);
        files.push('chat/chat.css', 'chat/chat.js');
        for (const file of files) {
            const res = await fetch('http://127.0.0.1:' + server.address().port + '/' + file);
            if (!res.ok || res.headers.get('content-type')?.includes('text/html')) {
                throw new Error('Aset tidak tersedia: ' + file);
            }
            await fs.mkdir(path.dirname(path.join(out, file)), { recursive: true });
            await fs.writeFile(path.join(out, file), Buffer.from(await res.arrayBuffer()));
        }
        console.log(files.length + ' aset siap di public');
    } finally {
        server.close();
    }
}
build().catch(err => {
    console.error(err.message);
    process.exitCode = 1;
});
