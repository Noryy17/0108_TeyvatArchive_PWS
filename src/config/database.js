const { Sequelize } = require('sequelize');
const databaseOptions = require('./db-options');

const setup = process.env.TEYVAT_SETUP === '1';
if (!setup && process.env.VERCEL !== '1') require('dotenv').config();
module.exports = new Sequelize(databaseOptions(process.env, setup));
