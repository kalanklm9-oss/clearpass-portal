const clearanceService = require('../services/clearanceService');

async function requestClearance(req, res) {
  try {
    const { studentId, purpose } = req.body;
    if (!studentId || !purpose) {
      return res.status(400).json({ error: 'studentId and purpose are required' });
    }
    const result = await clearanceService.createClearanceRequest(studentId, purpose);
    return res.status(201).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create clearance request' });
  }
}

async function getStudentClearance(req, res) {
  try {
    const data = await clearanceService.getClearanceByStudent(req.params.studentId);
    if (!data) {
      return res.status(404).json({ error: 'No clearance request found' });
    }
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch clearance status' });
  }
}

async function approveDepartment(req, res) {
  try {
    const { requestId, authorityRole, officerId, status, dueAmount, remarks } = req.body;
    if (!requestId || !authorityRole || !status) {
      return res.status(400).json({ error: 'requestId, authorityRole, and status are required' });
    }
    const updated = await clearanceService.updateApproval({
      requestId,
      authorityRole,
      officerId,
      status,
      dueAmount,
      remarks
    });
    return res.json(updated);
  } catch (err) {
    console.error(err);
    return res.status(err.statusCode || 500).json({ error: err.message || 'Failed to update department approval' });
  }
}

async function getPendingForOfficer(req, res) {
  try {
    const rows = await clearanceService.getPendingByRole(req.params.role);
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch pending approvals' });
  }
}

async function verifyCertificate(req, res) {
  try {
    const data = await clearanceService.verifyByToken(req.params.token);
    if (!data) {
      return res.status(404).json({ error: 'Certificate token not found' });
    }
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to verify certificate' });
  }
}

async function submitDispute(req, res) {
  try {
    const { approvalId, studentId, reason } = req.body;
    if (!approvalId || !studentId || !reason) {
      return res.status(400).json({ error: 'approvalId, studentId, and reason are required' });
    }
    const dispute = await clearanceService.createDispute(approvalId, studentId, reason);
    return res.status(201).json(dispute);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'Failed to submit dispute' });
  }
}

async function listDisputes(req, res) {
  try {
    const rows = await clearanceService.getOpenDisputes();
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'Failed to fetch disputes' });
  }
}

async function resolveDispute(req, res) {
  try {
    const { vpId, decision, note } = req.body;
    if (!decision) {
      return res.status(400).json({ error: 'decision (WAIVED or REJECTED) is required' });
    }
    const result = await clearanceService.resolveDispute({
      disputeId: Number(req.params.id),
      vpId: vpId || null,
      decision,
      note
    });
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'Failed to resolve dispute' });
  }
}

async function revokeRequest(req, res) {
  try {
    const result = await clearanceService.revokeClearance(Number(req.params.id), req.body?.reason);
    return res.json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'Failed to revoke No-Due Slip' });
  }
}

module.exports = {
  requestClearance,
  getStudentClearance,
  approveDepartment,
  getPendingForOfficer,
  submitDispute,
  listDisputes,
  resolveDispute,
  revokeRequest,
  verifyCertificate
};
