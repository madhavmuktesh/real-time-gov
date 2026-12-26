const Officer = require('../models/Officer');
const AttendanceLog = require('../models/AttendanceLog');
const Office = require('../models/Office');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');


// Haversine formula to calculate distance in meters between two GPS coordinates
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const getOfficerOfficeRef = (officer) => officer.officeId || officer.office;

// @desc    Officer login
// @route   POST /api/officers/login
// @access  Public
exports.loginOfficer = async (req, res) => {
  try {
    const { employeeId, password } = req.body;

    if (!employeeId || !password) {
      return res.status(400).json({ message: 'Employee ID and password are required.' });
    }

    const officer = await Officer.findOne({ employeeId });

    if (!officer || !officer.password) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, officer.password);

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    const officeRef = getOfficerOfficeRef(officer);

    const token = jwt.sign(
      {
        id: officer._id,
        role: 'officer',
        officeId: officeRef,
      },
      process.env.JWT_SECRET || 'supersecretkey',
      { expiresIn: '12h' }
    );

    return res.status(200).json({
      message: 'Login successful',
      token,
      officer: {
        id: officer._id,
        name: officer.name,
        role: 'officer',
        officeId: officeRef,
      },
    });
  } catch (error) {
    console.error('Officer Login Error:', error);
    return res.status(500).json({ message: 'Server Error during login' });
  }
};

// @desc    Set password for invited officer
// @route   POST /api/officers/set-password
// @access  Public
exports.setPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: 'Token and password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const officer = await Officer.findOne({
      inviteToken: hashedToken,
      inviteTokenExpire: { $gt: Date.now() },
    });

    if (!officer) {
      return res.status(400).json({ message: 'Token is invalid or expired' });
    }

    const salt = await bcrypt.genSalt(10);
    officer.password = await bcrypt.hash(password, salt);
    officer.inviteToken = undefined;
    officer.inviteTokenExpire = undefined;
    officer.isActive = true;

    await officer.save();

    return res.status(200).json({ message: 'Password set successfully' });
  } catch (error) {
    console.error('Set Password Error:', error);
    return res.status(500).json({ message: 'Server error while setting password.' });
  }
};

// @desc    Officer morning check-in
// @route   POST /api/officers/check-in
// @access  Private
exports.checkIn = async (req, res) => {
  try {
    const { officerId, lat, lng, expectedCheckOut, checkInPhotoUrl, initialComment } = req.body;

    const officer = await Officer.findById(officerId);
    if (!officer) {
      return res.status(404).json({ message: 'Officer not found' });
    }

    const officeRef = getOfficerOfficeRef(officer);
    if (!officeRef) {
      return res.status(404).json({ message: 'Officer has no assigned office' });
    }

    const office = await Office.findById(officeRef);
    if (!office) {
      return res.status(404).json({ message: 'Assigned office not found' });
    }

    const officeLat = office.location?.gpsCoordinates?.lat;
    const officeLng = office.location?.gpsCoordinates?.lng;

    if (officeLat == null || officeLng == null) {
      return res.status(400).json({ message: 'Office GPS coordinates are not configured.' });
    }

    const distance = calculateDistance(Number(lat), Number(lng), officeLat, officeLng);

    if (distance > 100) {
      return res.status(403).json({
        message: `Check-in failed. You are ${Math.round(distance)} meters away from the office.`,
      });
    }

    const newLog = await AttendanceLog.create({
      officerId,
      checkInTime: new Date(),
      expectedCheckOut,
      checkInPhotoUrl,
      comments: initialComment || 'Checked in to office.',
    });

    officer.currentStatus = 'Working';
    await officer.save();

    req.io.emit('statusUpdate', {
      officerId: officer._id,
      status: 'Working',
      officeId: office._id,
    });

    return res.status(200).json({ message: 'Check-in successful', log: newLog });
  } catch (error) {
    console.error('Check-In Error:', error);
    return res.status(500).json({ message: 'Server Error during check-in' });
  }
};

// @desc    Officer final check-out
// @route   POST /api/officers/check-out
// @access  Private
exports.checkOut = async (req, res) => {
  try {
    const { officerId, logId, closingComment } = req.body;

    const log = await AttendanceLog.findById(logId);
    if (!log) {
      return res.status(404).json({ message: 'Attendance log not found' });
    }

    log.actualCheckOut = new Date();
    if (closingComment) {
      log.comments = `${log.comments} | Checkout Note: ${closingComment}`;
    }
    await log.save();

    const officer = await Officer.findById(officerId);
    if (!officer) {
      return res.status(404).json({ message: 'Officer not found' });
    }

    const officeRef = getOfficerOfficeRef(officer);

    officer.currentStatus = 'Inactive';
    await officer.save();

    req.io.emit('statusUpdate', {
      officerId: officer._id,
      status: 'Inactive',
      officeId: officeRef,
    });

    return res.status(200).json({ message: 'Check-out successful' });
  } catch (error) {
    console.error('Check-Out Error:', error);
    return res.status(500).json({ message: 'Server Error during check-out' });
  }
};

// @desc    Update mid-day status
// @route   PUT /api/officers/status
// @access  Private
exports.updateStatus = async (req, res) => {
  try {
    const { officerId, logId, newStatus, updateComment } = req.body;

    const officer = await Officer.findById(officerId);
    if (!officer) {
      return res.status(404).json({ message: 'Officer not found' });
    }

    const officeRef = getOfficerOfficeRef(officer);

    officer.currentStatus = newStatus;
    await officer.save();

    if (updateComment && logId) {
      const log = await AttendanceLog.findById(logId);
      if (log) {
        log.comments = `${log.comments} | Update (${new Date().toLocaleTimeString()}): ${updateComment}`;
        await log.save();
      }
    }

    req.io.emit('statusUpdate', {
      officerId: officer._id,
      status: newStatus,
      officeId: officeRef,
    });

    return res.status(200).json({ message: `Status updated to ${newStatus}` });
  } catch (error) {
    console.error('Status Update Error:', error);
    return res.status(500).json({ message: 'Server Error updating status' });
  }
};

// @desc    Update an officer's profile details
// @route   PUT /api/admin/officers/:id
// @access  Private
exports.updateOfficerProfile = async (req, res) => {
  try {
    const officerId = req.params.id;

    const officer = await Officer.findById(officerId);
    if (!officer) {
      return res.status(404).json({ message: 'Officer not found' });
    }

    const officeRef = getOfficerOfficeRef(officer);

    if (
      req.user.role === 'office_admin' &&
      req.user.officeId !== officeRef?.toString()
    ) {
      return res.status(403).json({
        message: 'Access Denied. You can only edit officers within your assigned office.',
      });
    }

    const updatedOfficer = await Officer.findByIdAndUpdate(officerId, req.body, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      message: 'Officer updated',
      officer: updatedOfficer,
    });
  } catch (error) {
    console.error('Update Officer Error:', error);
    return res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get logged-in officer profile
// @route   GET /api/officers/me
// @access  Private
exports.getMyProfile = async (req, res) => {
  try {
    const officer = await Officer.findById(req.user.id)
      .select('-password -inviteToken -inviteTokenExpire')
      .populate('office');

    if (!officer) {
      return res.status(404).json({ message: 'Officer not found' });
    }

    return res.status(200).json(officer);
  } catch (error) {
    console.error('Get My Profile Error:', error);
    return res.status(500).json({ message: 'Server Error while fetching profile' });
  }
};