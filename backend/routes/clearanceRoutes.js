const express = require('express');
const router = express.Router();
const clearanceController = require('../controllers/clearanceController');
const { requireAuth, requireRoles } = require('../middleware/auth');

router.post('/requests', requireAuth, requireRoles('student'), clearanceController.requestClearance);
router.get('/requests/:studentId', requireAuth, clearanceController.getStudentClearance);
router.patch('/approvals', requireAuth, requireRoles('faculty_advisor', 'library', 'lab', 'sports', 'accounts', 'hod', 'principal'), clearanceController.approveDepartment);

module.exports = router;
