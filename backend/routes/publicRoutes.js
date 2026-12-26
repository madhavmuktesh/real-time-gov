const express = require('express');
const router = express.Router();
const { getOffices, getOfficeDetails } = require('../controllers/publicController');

// Search and filter offices by location
router.get('/offices', getOffices);

// Get specific office details and its live officer roster
router.get('/offices/:id', getOfficeDetails);

module.exports = router;