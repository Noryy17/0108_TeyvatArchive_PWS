const sequelize = require('../config/database');

const User = require('./User');
const RefreshToken = require('./RefreshToken');
const Region = require('./Region');
const Element = require('./Element');
const Character = require('./Character');
const Food = require('./Food');
const Weapon = require('./Weapon');
const Artifact = require('./Artifact');

// User - RefreshToken
User.hasMany(RefreshToken, {
    foreignKey: 'user_id',
    as: 'refreshTokens',
    onDelete: 'CASCADE'
});

RefreshToken.belongsTo(User, {
    foreignKey: 'user_id',
    as: 'user'
});

// Region - Character
Region.hasMany(Character, {
    foreignKey: 'region_id',
    as: 'characters',
    onDelete: 'RESTRICT'
});

Character.belongsTo(Region, {
    foreignKey: 'region_id',
    as: 'region'
});

// Element - Character
Element.hasMany(Character, {
    foreignKey: 'element_id',
    as: 'characters',
    onDelete: 'RESTRICT'
});

Character.belongsTo(Element, {
    foreignKey: 'element_id',
    as: 'element'
});

// Region - Food
Region.hasMany(Food, {
    foreignKey: 'region_id',
    as: 'foods',
    onDelete: 'SET NULL'
});

Food.belongsTo(Region, {
    foreignKey: 'region_id',
    as: 'region'
});

// Region - Weapon
Region.hasMany(Weapon, {
    foreignKey: 'origin_region_id',
    as: 'weapons',
    onDelete: 'SET NULL'
});

Weapon.belongsTo(Region, {
    foreignKey: 'origin_region_id',
    as: 'originRegion'
});

// Region - Artifact
Region.hasMany(Artifact, {
    foreignKey: 'origin_region_id',
    as: 'artifacts',
    onDelete: 'SET NULL'
});

Artifact.belongsTo(Region, {
    foreignKey: 'origin_region_id',
    as: 'originRegion'
});

module.exports = {
    sequelize,
    User,
    RefreshToken,
    Region,
    Element,
    Character,
    Food,
    Weapon,
    Artifact
};