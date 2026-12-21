const { Op } = require('sequelize');
const { User, RefreshToken } = require('../models');
const { verifyAccess } = require('../utils/token');

module.exports = async function authenticate(req, res, next) {
    const deny = () => res.status(401).json({
        success: false, message: 'Access token tidak valid atau sesi telah berakhir.'
    });
    const match = /^Bearer +([^\s]+)$/i.exec(req.get('Authorization') || '');
    if (!match) return deny();

    let claims;
    try {
        claims = verifyAccess(match[1]);
    } catch {
        return deny();
    }

    // Fetch the current role and check revocation on every protected request.
    const session = await RefreshToken.findOne({
        where: {
            id: claims.sid,
            user_id: claims.sub,
            revoked_at: null,
            expires_at: { [Op.gt]: new Date() }
        },
        attributes: ['id'],
        include: [{
            model: User, as: 'user', required: true,
            attributes: ['id', 'username', 'email', 'role']
        }]
    });
    if (!session) return deny();
    req.user = session.user;
    req.sessionId = session.id;
    next();
};
