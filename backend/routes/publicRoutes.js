const express = require('express');
const router = express.Router();
const c = require('../controllers/publicController');

router.get('/stats', c.getStats);
router.get('/locations', c.getLocations);
// Search and filter offices by text / location
router.get('/offices', c.getOffices);
// Specific office details and its live officer roster
router.get('/offices/:id', c.getOfficeDetails);

module.exports = router;
