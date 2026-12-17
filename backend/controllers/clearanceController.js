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
    return res.status(500).json({ error: 'Failed to update department approval' });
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

module.exports = {
  requestClearance,
  getStudentClearance,
  approveDepartment,
  getPendingForOfficer,
  verifyCertificate
};
