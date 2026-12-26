const express = require('express');
const router = express.Router();
const { registerCitizen, loginCitizen } = require('../controllers/authController');

// Open routes for Citizens
router.post('/register', registerCitizen);
router.post('/login', loginCitizen);

module.exports = router;