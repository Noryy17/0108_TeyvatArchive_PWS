const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Element = sequelize.define('Element', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'elements',
    timestamps: true,
    underscored: true
});

module.exports = Element;