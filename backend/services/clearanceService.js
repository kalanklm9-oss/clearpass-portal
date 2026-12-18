const db = require('../config/db');

const STAGE_1_PARALLEL = ['faculty_advisor', 'library', 'lab', 'sports', 'accounts'];
const AUTHORITIES = [...STAGE_1_PARALLEL, 'hod', 'principal'];

function supaHeaders(extra = {}) {
  const key = process.env.SUPABASE_ANON_KEY || '';
  const headers = {
    'Content-Type': 'application/json',
    apikey: key,
    ...extra
  };
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function supaFetch(path, options = {}) {
  const url = process.env.SUPABASE_URL;
  if (!url) throw new Error('SUPABASE_URL not configured');
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: supaHeaders(options.headers || {})
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((data && (data.message || data.error)) || `Supabase REST error (${res.status})`);
  }
  return data;
}

async function createClearanceRequest(studentId, purpose) {
  try {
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
  } catch (pgErr) {
    console.warn('PG createClearanceRequest failed, using Supabase REST:', pgErr.message);
    const created = await supaFetch('clearance_requests', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ student_id: studentId, purpose, overall_status: 'PENDING' })
    });
    const request = created[0];
    const approvalRows = AUTHORITIES.map((role) => ({
      request_id: request.id,
      authority_role: role,
      status: 'PENDING'
    }));
    await supaFetch('clearance_approvals', {
      method: 'POST',
      body: JSON.stringify(approvalRows)
    });
    return request;
  }
}

async function getClearanceByStudent(studentId) {
  try {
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
  } catch (pgErr) {
    console.warn('PG getClearanceByStudent failed, using Supabase REST:', pgErr.message);
    const reqs = await supaFetch(`clearance_requests?student_id=eq.${studentId}&order=created_at.desc&limit=1`);
    if (!reqs || reqs.length === 0) return null;
    const request = reqs[0];
    const approvals = await supaFetch(`clearance_approvals?request_id=eq.${request.id}&order=id.asc`);
    return { ...request, approvals: approvals || [] };
  }
}

async function updateApproval({ requestId, authorityRole, officerId, status, dueAmount = 0, remarks = '' }) {
  if (!AUTHORITIES.includes(authorityRole)) {
    const err = new Error(`Unknown authority role: ${authorityRole}`);
    err.statusCode = 400;
    throw err;
  }

  let existingApprovals = [];
  try {
    const res = await db.query(
      `SELECT * FROM clearance_approvals WHERE request_id = $1 ORDER BY id ASC`,
      [requestId]
    );
    existingApprovals = res.rows;
  } catch {
    existingApprovals = await supaFetch(`clearance_approvals?request_id=eq.${requestId}&order=id.asc`);
  }

  // Enforce 3-Stage Gating:
  // Stage 1 (5 parallel) -> Stage 2 (hod) -> Stage 3 (principal)
  if (status === 'CLEARED') {
    if (authorityRole === 'hod') {
      const pendingStage1 = STAGE_1_PARALLEL.filter((r) => {
        const row = existingApprovals.find((a) => a.authority_role === r);
        return !row || row.status !== 'CLEARED';
      });
      if (pendingStage1.length > 0) {
        const err = new Error(`Stage 2 blocked: All 5 parallel departments must clear first (${pendingStage1.join(', ')} pending).`);
        err.statusCode = 400;
        throw err;
      }
    } else if (authorityRole === 'principal') {
      const hodRow = existingApprovals.find((a) => a.authority_role === 'hod');
      if (!hodRow || hodRow.status !== 'CLEARED') {
        const err = new Error('Stage 3 blocked: HOD must approve before Principal final approval.');
        err.statusCode = 400;
        throw err;
      }
    }
  }

  let updatedRow = null;
  try {
    const res = await db.query(
      `UPDATE clearance_approvals
       SET officer_id = $1, status = $2, due_amount = $3, remarks = $4, verified_at = CURRENT_TIMESTAMP
       WHERE request_id = $5 AND authority_role = $6
       RETURNING *`,
      [officerId, status, dueAmount, remarks, requestId, authorityRole]
    );
    updatedRow = res.rows[0];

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
  } catch (pgErr) {
    console.warn('PG updateApproval failed, using Supabase REST:', pgErr.message);
    const updated = await supaFetch(
      `clearance_approvals?request_id=eq.${requestId}&authority_role=eq.${authorityRole}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          officer_id: officerId,
          status,
          due_amount: dueAmount,
          remarks,
          verified_at: new Date().toISOString()
        })
      }
    );
    updatedRow = updated[0];

    const allNow = await supaFetch(`clearance_approvals?request_id=eq.${requestId}`);
    const allCleared = allNow.length === AUTHORITIES.length && allNow.every((a) => a.status === 'CLEARED');
    if (allCleared) {
      const token = `CP-UKF-${new Date().getFullYear()}-${String(requestId).padStart(3, '0')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      await supaFetch(`clearance_requests?id=eq.${requestId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          overall_status: 'CLEARED',
          certificate_token: token,
          issued_at: new Date().toISOString()
        })
      });
    } else if (status === 'FLAGGED') {
      await supaFetch(`clearance_requests?id=eq.${requestId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          overall_status: 'FLAGGED',
          certificate_token: null,
          issued_at: null
        })
      });
    }
  }

  return updatedRow;
}

async function getPendingByRole(authorityRole) {
  try {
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
  } catch (pgErr) {
    console.warn('PG getPendingByRole failed, using Supabase REST:', pgErr.message);
    return supaFetch(`clearance_approvals?authority_role=eq.${authorityRole}&order=id.desc`);
  }
}

async function createDispute(approvalId, studentId, reason) {
  try {
    const res = await db.query(
      `INSERT INTO disputes (approval_id, student_id, reason, status)
       VALUES ($1, $2, $3, 'OPEN') RETURNING *`,
      [approvalId, studentId, reason]
    );
    return res.rows[0];
  } catch {
    const created = await supaFetch('disputes', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ approval_id: approvalId, student_id: studentId, reason, status: 'OPEN' })
    });
    return created[0];
  }
}

async function getOpenDisputes() {
  try {
    const res = await db.query(
      `SELECT d.*, ca.authority_role, ca.due_amount, ca.remarks AS officer_remarks, ca.request_id,
              u.identifier AS admission_no, u.full_name AS student_name
       FROM disputes d
       JOIN clearance_approvals ca ON d.approval_id = ca.id
       JOIN users u ON d.student_id = u.id
       ORDER BY d.created_at DESC`
    );
    return res.rows;
  } catch {
    return supaFetch('disputes?order=created_at.desc');
  }
}

async function resolveDispute({ disputeId, vpId, decision, note = '' }) {
  const status = decision === 'WAIVED' ? 'WAIVED' : 'REJECTED';
  let dispute = null;

  try {
    const res = await db.query(
      `UPDATE disputes
       SET status = $1, resolved_by = $2, resolution_note = $3, resolved_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [status, vpId, note, disputeId]
    );
    dispute = res.rows[0];
  } catch {
    const updated = await supaFetch(`disputes?id=eq.${disputeId}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status, resolved_by: vpId, resolution_note: note, resolved_at: new Date().toISOString() })
    });
    dispute = updated[0];
  }

  // If Vice Principal waives the due, clear that department approval
  if (dispute && status === 'WAIVED') {
    let approval = null;
    try {
      const aRes = await db.query(`SELECT * FROM clearance_approvals WHERE id = $1`, [dispute.approval_id]);
      approval = aRes.rows[0];
    } catch {
      const aRows = await supaFetch(`clearance_approvals?id=eq.${dispute.approval_id}`);
      approval = aRows[0];
    }
    if (approval) {
      await updateApproval({
        requestId: approval.request_id,
        authorityRole: approval.authority_role,
        officerId: vpId,
        status: 'CLEARED',
        dueAmount: 0,
        remarks: note || 'Due waived by Vice Principal'
      });
    }
  }

  return dispute;
}

async function revokeClearance(requestId, reason = 'Revoked by Admin') {
  try {
    const res = await db.query(
      `UPDATE clearance_requests SET overall_status = 'REVOKED' WHERE id = $1 RETURNING *`,
      [requestId]
    );
    return res.rows[0];
  } catch {
    const updated = await supaFetch(`clearance_requests?id=eq.${requestId}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ overall_status: 'REVOKED' })
    });
    return updated[0];
  }
}

async function verifyByToken(token) {
  try {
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
  } catch (pgErr) {
    console.warn('PG verifyByToken failed, using Supabase REST:', pgErr.message);
    const reqs = await supaFetch(`clearance_requests?certificate_token=eq.${encodeURIComponent(token)}&limit=1`);
    if (!reqs || reqs.length === 0) return null;
    const request = reqs[0];
    const approvals = await supaFetch(`clearance_approvals?request_id=eq.${request.id}&order=id.asc`);
    return { ...request, approvals: approvals || [] };
  }
}

module.exports = {
  STAGE_1_PARALLEL,
  AUTHORITIES,
  createClearanceRequest,
  getClearanceByStudent,
  updateApproval,
  getPendingByRole,
  createDispute,
  getOpenDisputes,
  resolveDispute,
  revokeClearance,
  verifyByToken
};
