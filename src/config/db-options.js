const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function databaseOptions(env, setup = false) {
    const base = { dialect: 'postgres', dialectModule: require('pg'), logging: false };
    if (!setup && env.VERCEL !== '1' && env.NODE_ENV !== 'production') {
        return {
            ...base, database: env.DB_NAME, username: env.DB_USER, password: env.DB_PASSWORD,
            host: env.DB_HOST, port: Number(env.DB_PORT || 5432)
        };
    }

    const host = env.SUPABASE_HOST?.trim();
    const username = env.SUPABASE_USER?.trim();
    if (!/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(host) ||
        !/^(?:postgres|teyvat_app)\.[a-z0-9]+$/.test(username) ||
        (setup && !username.startsWith('postgres.')) || !env.SUPABASE_PASSWORD) {
        throw new Error('Periksa SUPABASE_HOST, SUPABASE_USER dan SUPABASE_PASSWORD dari Shared Pooler.');
    }

    // DDL dan impor melalui session pooler. Request Vercel melalui transaction pooler.
    return {
        ...base, database: 'postgres', username, password: env.SUPABASE_PASSWORD,
        host, port: setup ? 5432 : 6543,
        define: { schema: 'teyvat' },
        dialectOptions: {
            // Supabase issues its own CA. Trust it only for this PostgreSQL connection.
            ssl: {
                ca: readFileSync(join(__dirname, 'supabase-root-2021.crt'), 'utf8'),
                rejectUnauthorized: true,
                servername: host
            },
            connectionTimeoutMillis: 10000
        },
        pool: { min: 0, max: 2, idle: 5000, acquire: 15000 }
    };
}

module.exports = databaseOptions;
