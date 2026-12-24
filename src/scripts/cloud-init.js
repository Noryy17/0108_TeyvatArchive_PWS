const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const file = '.env.cloud';
if (fs.existsSync(file)) {
    console.log('File .env.cloud sudah ada dan tidak diubah.');
} else {
    fs.writeFileSync(file, [
        '# Salin data Shared Pooler dari menu Connect. Jangan unggah file ini.',
        'SUPABASE_HOST=',
        'SUPABASE_USER=',
        'SUPABASE_PASSWORD=""',
        'JWT_SECRET=' + randomBytes(48).toString('hex'),
        ''
    ].join('\n'), { flag: 'wx', mode: 0o600 });
    console.log('Isi 3 nilai SUPABASE di .env.cloud. JWT_SECRET sudah dibuat khusus untuk cloud.');
}
