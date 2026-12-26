const express = require('express');
const router = express.Router();
const {
  loginOfficer,
  setPassword,
  checkIn,
  checkOut,
  updateStatus,
  getMyProfile
} = require('../controllers/officerController');
const { protect } = require('../middleware/auth');

// Public routes
router.post('/login', loginOfficer);
router.post('/set-password', setPassword);

// Protected routes
router.use(protect);

router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.put('/status', updateStatus);
router.get('/me', getMyProfile);

module.exports = router;