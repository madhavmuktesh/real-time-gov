const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { authLimiter, signupLimiter } = require('../middleware/rateLimit');
const office = require('../controllers/officeController');
const admin = require('../controllers/adminController');

const anyAdmin = authorize('super_admin', 'office_admin');
const superAdmin = authorize('super_admin');

// Public
router.post('/login', authLimiter, admin.loginAdmin);

// Everything below requires a valid admin session
router.use(protect, anyAdmin);

router.get('/me', admin.getMe);
router.put('/password', authLimiter, admin.changePassword);
router.get('/stats', admin.getStats);

// Admin accounts (super admin only)
router.get('/users', superAdmin, admin.listAdmins);
router.post('/users', superAdmin, admin.createAdmin);
router.delete('/users/:id', superAdmin, admin.deleteAdmin);

// Officers (office admins are scoped to their own office inside the controller)
router.get('/officers', admin.listOfficers);
router.post('/officers/invite', signupLimiter, admin.inviteOfficer);
router.post('/officers/:id/resend-invite', signupLimiter, admin.resendInvite);
router.put('/officers/:id', admin.updateOfficer);
router.delete('/officers/:id', admin.deleteOfficer);

// Attendance
router.get('/attendance', admin.listAttendance);
router.get('/attendance/:id/photo', admin.getAttendancePhoto);

// Citizen "not at desk" reports
router.get('/reports', admin.listReports);
router.put('/reports/:id', admin.reviewReport);

// Infrastructure
router.get('/offices', office.getAllOfficesAdmin);
router.post('/offices', superAdmin, office.createOffice);
router.put('/offices/:id', office.updateOffice);
router.delete('/offices/:id', superAdmin, office.deleteOffice);

module.exports = router;
