const jwt = require('jsonwebtoken');
const { randomBytes, createHash } = require('node:crypto');

const secret = process.env.JWT_SECRET;
if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('Konfigurasi JWT_SECRET belum siap. Jalankan node src/scripts/init-auth.js');
}

const issuer = 'teyvat-archive';
const audience = 'teyvat-api';
const ACCESS_SECONDS = 15 * 60;
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

function signAccess(userId, sessionId, expiresAt) {
    const remaining = Math.floor(expiresAt.getTime() / 1000) - Math.floor(Date.now() / 1000);
    const expiresIn = Math.min(ACCESS_SECONDS, remaining);
    if (expiresIn < 1) throw new Error('Session expired');
    const accessToken = jwt.sign({ sid: sessionId }, secret, {
        subject: String(userId), issuer, audience, algorithm: 'HS256', expiresIn
    });
    return { accessToken, expiresIn };
}

function verifyAccess(token) {
    return jwt.verify(token, secret, { issuer, audience, algorithms: ['HS256'] });
}

function newRefreshToken() {
    return randomBytes(32).toString('hex');
}

function hashToken(token) {
    return createHash('sha256').update(token).digest('hex');
}

module.exports = { signAccess, verifyAccess, newRefreshToken, hashToken, SESSION_MS };
