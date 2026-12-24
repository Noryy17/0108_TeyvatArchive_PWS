const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const bcrypt = require('bcrypt');
const dotenv = require('dotenv');
const { User, sequelize } = require('../models');

async function createAdmin(file) {
    if (!fs.existsSync(file)) {
        const email = 'demo-' + randomBytes(8).toString('hex') + '@example.com';
        const password = randomBytes(24).toString('hex');
        fs.writeFileSync(file, 'EMAIL=' + email + '\nPASSWORD=' + password + '\n',
            { mode: 0o600, flag: 'wx' });
    }
    const { EMAIL, PASSWORD } = dotenv.parse(fs.readFileSync(file));
    if (!/^demo-[0-9a-f]{16}@example\.com$/.test(EMAIL) || !/^[0-9a-f]{48}$/.test(PASSWORD)) {
        throw new Error('File admin tidak valid');
    }
    const existing = await User.findOne({ where: { email: EMAIL } });
    if (!existing) {
        await User.create({
            username: 'ArchiveAdmin', email: EMAIL, role: 'admin',
            password_hash: await bcrypt.hash(PASSWORD, 12)
        });
    } else if (existing.role !== 'admin' || !await bcrypt.compare(PASSWORD, existing.password_hash)) {
        throw new Error('Akun sudah ada dan tidak diubah.');
    }
    console.log('Admin siap. Buka ' + file + ' secara privat. Jangan unggah atau tampilkan saat demo.');
}

if (require.main === module) {
    const local = ['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host);
    if (!local || process.env.NODE_ENV === 'production') throw new Error('Gunakan PostgreSQL lokal.');
    createAdmin('.env.admin.local').catch(err => {
        console.error('Admin gagal dibuat. Periksa database dan file admin.', err.name);
        process.exitCode = 1;
    }).finally(() => sequelize.close());
}

module.exports = createAdmin;
