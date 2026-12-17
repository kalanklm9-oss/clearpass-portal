const db = require('../config/db');

const ROLE_REDIRECT = {
  student: 'student.html',
  faculty_advisor: 'faculty-advisor.html',
  hod: 'hod.html',
  library: 'library.html',
  lab: 'lab.html',
  accounts: 'accounts.html',
  sports: 'sports.html',
  vice_principal: 'vice-principal.html',
  principal: 'principal.html',
  admin: 'admin.html',
  developer: 'developer.html'
};

async function fetchUserViaSupabaseRest(identifier) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const q = encodeURIComponent(identifier.trim());
  const endpoint = `${url}/rest/v1/users?or=(identifier.ilike.${q},email.ilike.${q})&select=id,identifier,full_name,email,password_hash,role,department_id,semester,batch&limit=1`;
  const headers = { apikey: key };
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  const res = await fetch(endpoint, { headers });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows && rows.length > 0 ? rows[0] : null;
}

async function login(req, res) {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Identifier/email and password are required' });
    }

    let user = null;
    try {
      const result = await db.query(
        `SELECT u.id, u.identifier, u.full_name, u.email, u.password_hash, u.role, u.department_id, u.semester, u.batch, d.name AS department_name
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE LOWER(u.identifier) = LOWER($1) OR LOWER(u.email) = LOWER($1)
         LIMIT 1`,
        [identifier.trim()]
      );
      if (result.rows.length > 0) user = result.rows[0];
    } catch (pgErr) {
      console.warn('PG query failed, trying Supabase REST:', pgErr.message);
      user = await fetchUserViaSupabaseRest(identifier);
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials or user not seeded in database' });
    }

    if (user.password_hash !== password) {
      return res.status(401).json({ error: 'Invalid password' });
    }

    delete user.password_hash;
    return res.json({
      user,
      redirect: ROLE_REDIRECT[user.role] || 'student.html'
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Authentication failed: ' + err.message });
  }
}

module.exports = { login };
