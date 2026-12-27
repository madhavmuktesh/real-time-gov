const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { authLimiter, signupLimiter } = require('../middleware/rateLimit');
const c = require('../controllers/authController');

// Public citizen auth
router.post('/register', signupLimiter, c.registerCitizen);
router.post('/login', authLimiter, c.loginCitizen);

// Citizen-only
router.use(protect, authorize('citizen'));
router.get('/me', c.getMe);
router.get('/favorites', c.getFavorites);
router.put('/favorites/:officeId', c.toggleFavorite);
router.put('/password', authLimiter, c.changePassword);
router.post('/reports', c.reportAbsence);

module.exports = router;
