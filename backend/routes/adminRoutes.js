const express = require('express');
const router = express.Router();

// Middleware
const { protect, authorize } = require('../middleware/auth');

// Controller Imports
// (Notice we removed createOffice from this top block to prevent the collision)
const { 
  updateOffice, 
  deleteOffice, 
  getAllOfficesAdmin 
} = require('../controllers/officeController');

const { 
  createAdmin, 
  loginAdmin,
  inviteOfficer,
  createOffice // <-- We are keeping this new one!
} = require('../controllers/adminController');

// ==========================================
// 1. PUBLIC ROUTES (No token required)
// ==========================================
router.post('/login', loginAdmin);

// ==========================================
// ALL ROUTES BELOW REQUIRE A VALID JWT TOKEN
// ==========================================
router.use(protect);

// ==========================================
// 2. ADMIN USER MANAGEMENT
// ==========================================
// Only Super Admins can create other admins
router.post('/users', authorize('super_admin'), createAdmin);

// Both Admin types can invite a new Officer
router.post('/officers/invite', authorize('super_admin', 'office_admin'), inviteOfficer);


// ==========================================
// 3. INFRASTRUCTURE MANAGEMENT
// ==========================================
// Both Admin types can view the offices list
router.get('/offices', authorize('super_admin', 'office_admin'), getAllOfficesAdmin);

// Only Super Admins can build new physical offices in the database
router.post('/offices', authorize('super_admin'), createOffice);

// Both Admin types can update 
router.put('/offices/:id', authorize('super_admin', 'office_admin'), updateOffice);

// ONLY Super Admins can delete an entire office permanently
router.delete('/offices/:id', authorize('super_admin'), deleteOffice);

module.exports = router;