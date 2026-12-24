const { sequelize } = require('../models');

async function syncDatabase() {
    try {
        if (!['localhost', '127.0.0.1', '::1'].includes(sequelize.config.host) ||
            process.env.NODE_ENV === 'production') throw new Error('Gunakan db:sync hanya di PostgreSQL lokal.');
        await sequelize.authenticate();
        await sequelize.sync();

        console.log('Database synchronized successfully');
    } catch (error) {
        console.error('Synchronization failed:', error.message);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
}

syncDatabase();