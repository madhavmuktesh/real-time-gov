const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

const ISSUER = 'govconnect-api';
const AUDIENCE = 'govconnect-client';

// Session lengths per role: privileged accounts get shorter sessions.
const TTL = {
  citizen: '7d',
  officer: '12h',
  office_admin: '8h',
  super_admin: '8h',
};

exports.signToken = ({ id, role, officeId }) =>
  jwt.sign({ id: String(id), role, officeId: officeId ? String(officeId) : undefined }, jwtSecret, {
    algorithm: 'HS256',
    expiresIn: TTL[role] || '1h',
    issuer: ISSUER,
    audience: AUDIENCE,
  });

exports.verifyToken = (token) =>
  jwt.verify(token, jwtSecret, {
    algorithms: ['HS256'], // Pin the algorithm to block "alg: none" / key-confusion attacks
    issuer: ISSUER,
    audience: AUDIENCE,
  });
