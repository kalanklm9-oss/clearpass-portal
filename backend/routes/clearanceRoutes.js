const express = require('express');
const router = express.Router();
const clearanceController = require('../controllers/clearanceController');

router.post('/requests', clearanceController.requestClearance);
router.get('/requests/:studentId', clearanceController.getStudentClearance);
router.patch('/approvals', clearanceController.approveDepartment);

module.exports = router;
