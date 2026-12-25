const bcrypt = require('bcrypt');
const { Op, UniqueConstraintError } = require('sequelize');
const { sequelize, User, RefreshToken } = require('../models');
const { signAccess, newRefreshToken, hashToken, SESSION_MS } = require('../utils/token');

const rounds = 12;
const dummyHash = bcrypt.hashSync(newRefreshToken(), rounds);

function profile(user) {
    const { id, username, email, role } = user;
    return { id, username, email, role };
}

async function issueSession(userId, expiresAt, transaction) {
    const refreshToken = newRefreshToken();
    const session = await RefreshToken.create({
        user_id: userId, token_hash: hashToken(refreshToken), expires_at: expiresAt
    }, { transaction });
    return { ...signAccess(userId, session.id, expiresAt), refreshToken };
}

async function register(req, res) {
    const { username, email, password } = req.body;
    try {
        const user = await User.create({
            username, email, password_hash: await bcrypt.hash(password, rounds), role: 'user'
        }, {
            // The server role may insert profile fields, but PostgreSQL owns the ID.
            fields: ['username', 'email', 'password_hash', 'role']
        });
        return res.status(201).json({ success: true, data: profile(user) });
    } catch (err) {
        if (err instanceof UniqueConstraintError) {
            return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
        }
        throw err;
    }
}

async function login(req, res) {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    const matches = await bcrypt.compare(password, user?.password_hash || dummyHash);
    if (!user || !matches) {
        return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const tokens = await sequelize.transaction(t =>
        issueSession(user.id, new Date(Date.now() + SESSION_MS), t)
    );
    return res.json({ success: true, data: { user: profile(user), ...tokens } });
}

async function refresh(req, res) {
    const tokens = await sequelize.transaction(async transaction => {
        // PostgreSQL only lets one concurrent request claim an active token.
        const [count, rows] = await RefreshToken.update({ revoked_at: new Date() }, {
            where: {
                token_hash: hashToken(req.body.refreshToken),
                revoked_at: null,
                expires_at: { [Op.gt]: new Date(Date.now() + 1000) }
            },
            returning: true, transaction
        });
        if (!count) return null;
        const previous = rows[0];
        return issueSession(previous.user_id, previous.expires_at, transaction);
    });
    if (!tokens) {
        return res.status(401).json({ success: false, message: 'Refresh token tidak berlaku.' });
    }
    return res.json({ success: true, data: tokens });
}

function me(req, res) {
    return res.json({ success: true, data: profile(req.user) });
}

async function logout(req, res) {
    const [count] = await RefreshToken.update({ revoked_at: new Date() }, {
        where: { id: req.sessionId, user_id: req.user.id, revoked_at: null }
    });
    if (!count) {
        return res.status(401).json({ success: false, message: 'Sesi sudah berganti atau berakhir.' });
    }
    return res.json({ success: true, message: 'Logout berhasil.' });
}

module.exports = { register, login, refresh, me, logout };
