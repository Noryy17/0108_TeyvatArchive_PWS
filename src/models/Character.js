const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Character = sequelize.define('Character', {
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
    region_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    element_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    weapon_type: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    is_playable: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false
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
    tableName: 'characters',
    timestamps: true,
    underscored: true
});

module.exports = Character;