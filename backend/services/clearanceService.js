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
  } else if (status === 'FLAGGED') {
    await db.query(
      `UPDATE clearance_requests
       SET overall_status = 'FLAGGED', certificate_token = NULL, issued_at = NULL
       WHERE id = $1`,
      [requestId]
    );
  }

  return res.rows[0];
}

async function getPendingByRole(authorityRole) {
  const res = await db.query(
    `SELECT ca.id AS approval_id, ca.request_id, ca.authority_role, ca.status, ca.due_amount, ca.remarks, ca.verified_at,
            cr.purpose, cr.overall_status, cr.created_at,
            u.id AS student_id, u.identifier AS admission_no, u.full_name AS student_name, u.semester, u.batch,
            d.name AS department_name
     FROM clearance_approvals ca
     JOIN clearance_requests cr ON ca.request_id = cr.id
     JOIN users u ON cr.student_id = u.id
     LEFT JOIN departments d ON u.department_id = d.id
     WHERE ca.authority_role = $1
     ORDER BY cr.created_at DESC`,
    [authorityRole]
  );
  return res.rows;
}

async function verifyByToken(token) {
  const reqRes = await db.query(
    `SELECT cr.*, u.identifier AS admission_no, u.full_name AS student_name, u.semester, u.batch, d.name AS department_name
     FROM clearance_requests cr
     JOIN users u ON cr.student_id = u.id
     LEFT JOIN departments d ON u.department_id = d.id
     WHERE cr.certificate_token = $1
     LIMIT 1`,
    [token]
  );
  if (reqRes.rows.length === 0) return null;

  const request = reqRes.rows[0];
  const approvalsRes = await db.query(
    `SELECT ca.*, u.full_name AS officer_name
     FROM clearance_approvals ca
     LEFT JOIN users u ON ca.officer_id = u.id
     WHERE ca.request_id = $1
     ORDER BY ca.id ASC`,
    [request.id]
  );
  return { ...request, approvals: approvalsRes.rows };
}

module.exports = {
  createClearanceRequest,
  getClearanceByStudent,
  updateApproval,
  getPendingByRole,
  verifyByToken
};
