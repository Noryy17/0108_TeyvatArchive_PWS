// Only fill a missing JWT_SECRET in the project's existing .env.
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const dotenv = require('dotenv');

const file = path.resolve(__dirname, '../../.env');
if (!fs.existsSync(file)) {
    throw new Error('Buat .env dari .env.example lalu isi konfigurasi PostgreSQL.');
}
const current = fs.readFileSync(file, 'utf8');
const secret = dotenv.parse(current).JWT_SECRET;
if (secret && Buffer.byteLength(secret) >= 32) {
    console.log('JWT_SECRET sudah ada. Tidak ada perubahan.');
} else if (secret) {
    throw new Error('JWT_SECRET terlalu pendek. Periksa .env sebelum mengganti kunci.');
} else {
    const lines = current.split(/\r?\n/);
    const indices = lines.map((line, i) => /^\s*(?:export\s+)?JWT_SECRET\s*=/.test(line) ? i : -1)
        .filter(i => i >= 0);
    if (indices.length > 1) throw new Error('Ada lebih dari satu JWT_SECRET di .env.');
    const newLine = 'JWT_SECRET=' + randomBytes(32).toString('hex');
    const eol = current.includes('\r\n') ? '\r\n' : '\n';
    if (indices.length === 1) {
        lines[indices[0]] = newLine;
        fs.writeFileSync(file, lines.join(eol));
    } else {
        fs.appendFileSync(file, eol + newLine + eol);
    }
    console.log('JWT_SECRET disimpan ke .env lokal.');
}
