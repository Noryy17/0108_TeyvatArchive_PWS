const fs = require('node:fs');
const dotenv = require('dotenv');
const env = dotenv.parse(fs.readFileSync('.env.cloud'));
if (!/^[a-f0-9]{96}$/.test(env.JWT_SECRET)) throw new Error('Periksa JWT_SECRET di .env.cloud.');
for (const name of ['SUPABASE_HOST', 'SUPABASE_USER', 'SUPABASE_PASSWORD']) {
    process.env[name] = env[name] || '';
}
process.env.TEYVAT_SETUP = '1';
const { sequelize, Character } = require('../models');
const seed = require('./seed-catalog');
const createAdmin = require('./admin');

async function prepare() {
    await sequelize.authenticate();
    await sequelize.query('CREATE SCHEMA IF NOT EXISTS "teyvat"');
    await sequelize.sync();
    // Hanya mengisi katalog kosong. Jangan timpa perubahan admin saat dijalankan ulang.
    if (await Character.count() === 0) {
        await seed({ cloud: true });
    } else {
        console.log('Katalog sudah terisi, impor dilewati.');
    }
    await createAdmin('.env.admin.cloud');
    console.log('Supabase siap. Masukkan empat nilai .env.cloud ke pengaturan Vercel.');
}

prepare().catch(err => {
    console.error('Setup gagal. Periksa koneksi, izin schema dan konfigurasi pooler.',
        err.name, err.original?.code || err.code || '');
    process.exitCode = 1;
}).finally(() => sequelize.close());
