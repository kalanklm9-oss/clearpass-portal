const express = require('express');
const router = express.Router();
const clearanceController = require('../controllers/clearanceController');

router.post('/requests', clearanceController.requestClearance);
router.get('/requests/:studentId', clearanceController.getStudentClearance);
router.get('/pending/:role', clearanceController.getPendingForOfficer);
router.patch('/approvals', clearanceController.approveDepartment);
router.get('/verify/:token', clearanceController.verifyCertificate);

module.exports = router;
