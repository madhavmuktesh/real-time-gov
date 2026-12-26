const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const c = require('../controllers/officerController');

// Public routes (rate limited against brute force / token guessing)
router.post('/login', authLimiter, c.loginOfficer);
router.post('/set-password', authLimiter, c.setPassword);

// Officer-only routes. Every action applies to the logged-in officer —
// the officer id is taken from the verified token, never from the request body.
router.use(protect, authorize('officer'));

router.get('/me', c.getMyProfile);
router.get('/attendance/today', c.getTodayAttendance);
router.get('/attendance/history', c.getAttendanceHistory);
router.post('/check-in', c.checkIn);
router.post('/check-out', c.checkOut);
router.put('/status', c.updateStatus);
router.put('/password', authLimiter, c.changePassword);

module.exports = router;
