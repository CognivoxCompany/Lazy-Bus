const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const ALG = 'HS256';

/** Signs an access token bound to a server-side session (sid). Role is NOT trusted from the token. */
function signAccessToken({ userId, sessionId }) {
  return jwt.sign({ sid: String(sessionId) }, env.jwt.secret, {
    algorithm: ALG,
    subject: String(userId),
    jwtid: crypto.randomUUID(),
    expiresIn: env.jwt.expiresIn,
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.secret, {
    algorithms: [ALG],
    issuer: env.jwt.issuer,
    audience: env.jwt.audience,
  });
}

module.exports = { signAccessToken, verifyAccessToken };
