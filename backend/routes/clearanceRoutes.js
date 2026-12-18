const express = require('express');
const router = express.Router();
const clearanceController = require('../controllers/clearanceController');

router.post('/requests', clearanceController.requestClearance);
router.get('/requests/:studentId', clearanceController.getStudentClearance);
router.patch('/requests/:id/revoke', clearanceController.revokeRequest);
router.get('/pending/:role', clearanceController.getPendingForOfficer);
router.patch('/approvals', clearanceController.approveDepartment);
router.post('/disputes', clearanceController.submitDispute);
router.get('/disputes', clearanceController.listDisputes);
router.patch('/disputes/:id/resolve', clearanceController.resolveDispute);
router.get('/verify/:token', clearanceController.verifyCertificate);

module.exports = router;
