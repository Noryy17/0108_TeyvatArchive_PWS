const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Weapon = sequelize.define('Weapon', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    source_id: { type: DataTypes.INTEGER, unique: true, allowNull: true },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    rarity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1,
            max: 5
        }
    },
    weapon_type: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    origin_region_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    image_url: {
        type: DataTypes.STRING(2048),
        allowNull: true
    }
}, {
    tableName: 'weapons',
    timestamps: true,
    underscored: true
});

module.exports = Weapon;