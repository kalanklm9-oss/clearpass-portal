const db = require('../config/db');

const AUTHORITIES = [
  'faculty_advisor',
  'library',
  'lab',
  'sports',
  'accounts',
  'hod',
  'principal'
];

async function createClearanceRequest(studentId, purpose) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const reqRes = await client.query(
      `INSERT INTO clearance_requests (student_id, purpose, overall_status)
       VALUES ($1, $2, 'PENDING') RETURNING *`,
      [studentId, purpose]
    );
    const request = reqRes.rows[0];

    for (const role of AUTHORITIES) {
      await client.query(
        `INSERT INTO clearance_approvals (request_id, authority_role, status)
         VALUES ($1, $2, 'PENDING')`,
        [request.id, role]
      );
    }

    await client.query('COMMIT');
    return request;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getClearanceByStudent(studentId) {
  const reqRes = await db.query(
    `SELECT * FROM clearance_requests WHERE student_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [studentId]
  );
  if (reqRes.rows.length === 0) return null;

  const request = reqRes.rows[0];
  const approvalsRes = await db.query(
    `SELECT * FROM clearance_approvals WHERE request_id = $1 ORDER BY id ASC`,
    [request.id]
  );

  return { ...request, approvals: approvalsRes.rows };
}

async function updateApproval({ requestId, authorityRole, officerId, status, dueAmount = 0, remarks = '' }) {
  const res = await db.query(
    `UPDATE clearance_approvals
     SET officer_id = $1, status = $2, due_amount = $3, remarks = $4, verified_at = CURRENT_TIMESTAMP
     WHERE request_id = $5 AND authority_role = $6
     RETURNING *`,
    [officerId, status, dueAmount, remarks, requestId, authorityRole]
  );

  // Check if all authorities cleared
  const pendingRes = await db.query(
    `SELECT COUNT(*) FROM clearance_approvals WHERE request_id = $1 AND status <> 'CLEARED'`,
    [requestId]
  );

  if (Number(pendingRes.rows[0].count) === 0) {
    const token = `CP-UKF-${new Date().getFullYear()}-${String(requestId).padStart(3, '0')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    await db.query(
      `UPDATE clearance_requests
       SET overall_status = 'CLEARED', certificate_token = $1, issued_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [token, requestId]
    );
  }

  return res.rows[0];
}

module.exports = {
  createClearanceRequest,
  getClearanceByStudent,
  updateApproval
};
