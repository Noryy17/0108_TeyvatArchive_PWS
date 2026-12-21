const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Artifact = sequelize.define('Artifact', {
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
    two_piece_effect: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    four_piece_effect: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    origin_region_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    domain_location: {
        type: DataTypes.STRING(150),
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
    tableName: 'artifacts',
    timestamps: true,
    underscored: true
});

module.exports = Artifact;