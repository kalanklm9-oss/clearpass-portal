const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

function verifyPassword(password, stored) {
  const [scheme, salt, expected] = String(stored || '').split('$');
  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

async function login(req, res) {
  const { identifier, password } = req.body || {};
  if (!identifier || !password) return res.status(400).json({ error: 'identifier and password are required' });
  const result = await db.query(
    `SELECT id, identifier, full_name, email, password_hash, role, department_id
     FROM users WHERE LOWER(identifier) = LOWER($1) OR LOWER(email) = LOWER($1) LIMIT 1`,
    [identifier.trim()]
  );
  const user = result.rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const payload = { id: user.id, identifier: user.identifier, name: user.full_name, role: user.role };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
  delete user.password_hash;
  res.json({ token, user });
}

module.exports = { login };
