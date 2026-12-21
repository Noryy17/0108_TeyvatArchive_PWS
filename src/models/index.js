const sequelize = require('../config/database');

const User = require('./User');
const RefreshToken = require('./RefreshToken');
const Region = require('./Region');
const Element = require('./Element');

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

module.exports = {
    sequelize,
    User,
    RefreshToken,
    Region,
    Element
};