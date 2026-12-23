const devTerminal = process.env.npm_lifecycle_event === 'dev' && process.stdout.isTTY;
if (devTerminal) process.env.DOTENV_CONFIG_QUIET = 'true';

require('dotenv').config();

const app = require('./app');
const sequelize = require('./config/database');
const startupBanner = require('./utils/startup-banner');

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await sequelize.authenticate();
    } catch (error) {
        console.error('Database connection failed:', error.message);
        process.exit(1);
    }

    app.listen(PORT, function (error) {
        if (error) {
            console.error('Server startup failed:', error.message);
            process.exit(1);
        }

        const port = this.address().port;
        if (devTerminal) {
            const color = !process.env.NO_COLOR && process.env.TERM !== 'dumb' && process.stdout.hasColors();
            console.log(startupBanner(port, process.stdout.columns, color));
        } else {
            console.log('PostgreSQL connected successfully');
            console.log(`Teyvat Archive API running on port ${port}`);
        }
    });
}

startServer();
