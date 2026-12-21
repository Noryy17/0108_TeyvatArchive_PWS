const { sequelize } = require('../models');

async function syncDatabase() {
    try {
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