const crypto = require('crypto');
const { trusted } = require('mongoose');
const Officer = require('../models/Officer');
const AttendanceLog = require('../models/AttendanceLog');
const Office = require('../models/Office');
const v = require('../utils/validate');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signToken } = require('../utils/token');
const { calculateDistance } = require('../utils/distanceCalc');
const { emitOfficerStatus } = require('../utils/realtime');
const { activeReportsFor } = require('../utils/absenceReports');
const { geofenceRadiusMeters } = require('../config/env');

const MAX_PHOTO_CHARS = 550 * 1024; // ~400 KB JPEG once base64-encoded
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const SELF_STATUSES = ['Working', 'Field Duty', 'On Break'];

const appendComment = (log, label, text) => {
  log.comments = `${log.comments ? `${log.comments} | ` : ''}${label}: ${text}`.slice(-5000);
};

const findOpenLog = (officerId) =>
  AttendanceLog.findOne({ officerId, actualCheckOut: trusted({ $exists: false }) }).sort({ checkInTime: -1 });

// @desc    Officer login
// @route   POST /api/officers/login
// @access  Public (rate limited)
exports.loginOfficer = async (req, res) => {
  const employeeId = v.str(req.body.employeeId, 'Employee ID', { max: 50 });
  const officer = await Officer.findOne({ employeeId }).select('+password');

  if (!(await verifyPassword(req.body.password, officer?.password))) {
    return res.status(401).json({ message: 'Invalid Employee ID or password.' });
  }

  officer.lastLoginAt = new Date();
  await officer.save();

  const token = signToken({ id: officer._id, role: 'officer', officeId: officer.office });
  res.json({
    message: 'Login successful',
    token,
    user: { id: String(officer._id), name: officer.name, role: 'officer', officeId: String(officer.office) },
  });
};

// @desc    Set password for invited officer
// @route   POST /api/officers/set-password
// @access  Public (token protected, rate limited)
exports.setPassword = async (req, res) => {
  const token = v.str(req.body.token, 'Token', { max: 128 });
  const password = v.password(req.body.password);
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const officer = await Officer.findOne({
    inviteToken: hashedToken,
    inviteTokenExpire: trusted({ $gt: new Date() }),
  });

  if (!officer) {
    return res.status(400).json({ message: 'This setup link is invalid or has expired. Ask your administrator for a new invite.' });
  }

  officer.password = await hashPassword(password);
  officer.inviteToken = undefined;
  officer.inviteTokenExpire = undefined;
  await officer.save();

  res.json({ message: 'Password set successfully. You can now log in.', employeeId: officer.employeeId });
};

// @desc    Get logged-in officer profile
// @route   GET /api/officers/me
exports.getMyProfile = async (req, res) => {
  const officer = await Officer.findById(req.user.id).populate('office').lean();
  const absenceReports = (await activeReportsFor([officer]))[String(officer._id)] || null;
  res.json({ ...officer, geofenceRadiusMeters, absenceReports });
};

// @desc    Today's open shift (if any) — lets the portal survive page refreshes
// @route   GET /api/officers/attendance/today
exports.getTodayAttendance = async (req, res) => {
  const log = await findOpenLog(req.user.id).lean();
  res.json({ log });
};

// @desc    Recent attendance history for the logged-in officer
// @route   GET /api/officers/attendance/history
exports.getAttendanceHistory = async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 30, 100);
  const logs = await AttendanceLog.find({ officerId: req.user.id }).sort({ checkInTime: -1 }).limit(limit).lean();

  const completed = logs.filter((l) => l.actualCheckOut);
  const totalMinutes = completed.reduce((sum, l) => sum + (new Date(l.actualCheckOut) - new Date(l.checkInTime)) / 60000, 0);

  res.json({
    logs,
    summary: {
      days: logs.length,
      totalHours: Math.round(totalMinutes / 6) / 10,
      averageHours: completed.length ? Math.round(totalMinutes / completed.length / 6) / 10 : 0,
      autoCheckouts: logs.filter((l) => l.autoCheckedOut).length,
    },
  });
};

// @desc    Officer morning check-in (geofenced, with selfie)
// @route   POST /api/officers/check-in
exports.checkIn = async (req, res) => {
  const lat = v.number(req.body.lat, 'Latitude', { min: -90, max: 90 });
  const lng = v.number(req.body.lng, 'Longitude', { min: -180, max: 180 });
  const accuracy = v.number(req.body.accuracy, 'Accuracy', { min: 0, max: 100000, required: false });
  const comment = v.str(req.body.initialComment, 'Comment', { required: false, max: 500 });

  const photo = req.body.checkInPhotoUrl;
  if (typeof photo !== 'string' || !PHOTO_RE.test(photo)) v.fail('A valid check-in photo is required.');
  if (photo.length > MAX_PHOTO_CHARS) v.fail('Check-in photo is too large.');

  const expectedCheckOut = new Date(req.body.expectedCheckOut);
  const now = Date.now();
  if (Number.isNaN(expectedCheckOut.getTime())) v.fail('Shift end time is invalid.');
  if (expectedCheckOut.getTime() <= now + 5 * 60 * 1000) v.fail('Shift end time must be at least 5 minutes from now.');
  if (expectedCheckOut.getTime() > now + 16 * 60 * 60 * 1000) v.fail('Shift cannot be longer than 16 hours.');

  if (await findOpenLog(req.user.id)) {
    return res.status(409).json({ message: 'You are already checked in. Check out before starting a new shift.' });
  }

  const officer = await Officer.findById(req.user.id);
  const office = await Office.findById(officer.office).lean();
  if (!office) return res.status(404).json({ message: 'Your assigned office was not found.' });

  const officeLat = office.location?.gpsCoordinates?.lat;
  const officeLng = office.location?.gpsCoordinates?.lng;
  if (officeLat == null || officeLng == null) {
    return res.status(400).json({ message: 'Office GPS coordinates are not configured. Contact your administrator.' });
  }

  const distance = calculateDistance(lat, lng, officeLat, officeLng);
  if (distance > geofenceRadiusMeters) {
    return res.status(403).json({
      message: `Check-in failed. You are ${Math.round(distance)} m away from the office (allowed: ${geofenceRadiusMeters} m).`,
      distance: Math.round(distance),
    });
  }

  const log = await AttendanceLog.create({
    officerId: officer._id,
    office: office._id,
    checkInTime: new Date(),
    expectedCheckOut,
    checkInPhotoUrl: photo,
    checkInLocation: { lat, lng, accuracy, distanceMeters: Math.round(distance) },
    comments: `Check-in: ${comment || 'Arrived at office.'}`,
  });

  officer.currentStatus = 'Working';
  officer.statusNote = '';
  officer.statusUpdatedAt = new Date();
  await officer.save();
  emitOfficerStatus(req.io, officer);

  const { checkInPhotoUrl: _omit, ...logData } = log.toObject();
  res.status(201).json({ message: 'Checked in successfully. Have a productive day!', log: logData });
};

// @desc    Officer final check-out
// @route   POST /api/officers/check-out
exports.checkOut = async (req, res) => {
  const comment = v.str(req.body.closingComment, 'Comment', { required: false, max: 500 });

  const log = await findOpenLog(req.user.id);
  if (!log) return res.status(409).json({ message: 'You are not checked in.' });

  log.actualCheckOut = new Date();
  if (comment) appendComment(log, 'Check-out', comment);
  await log.save();

  const officer = await Officer.findByIdAndUpdate(
    req.user.id,
    { currentStatus: 'Inactive', statusNote: '', statusUpdatedAt: new Date() },
    { returnDocument: 'after' }
  );
  emitOfficerStatus(req.io, officer);

  res.json({ message: 'Checked out successfully. See you tomorrow!', log: log.toObject({ transform: (doc, ret) => { delete ret.checkInPhotoUrl; return ret; } }) });
};

// @desc    Update live status during a shift (Working / Field Duty / On Break)
// @route   PUT /api/officers/status
exports.updateStatus = async (req, res) => {
  const newStatus = v.oneOf(req.body.newStatus, 'Status', SELF_STATUSES);
  const statusNote = v.str(req.body.statusNote, 'Status note', { required: false, max: 140 });
  const comment = v.str(req.body.updateComment, 'Comment', { required: false, max: 500 });

  const log = await findOpenLog(req.user.id);
  if (!log) return res.status(409).json({ message: 'Check in first to update your live status.' });

  const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  appendComment(log, `${newStatus} (${time})`, comment || statusNote || 'Status changed');
  await log.save();

  const officer = await Officer.findByIdAndUpdate(
    req.user.id,
    { currentStatus: newStatus, statusNote, statusUpdatedAt: new Date() },
    { returnDocument: 'after' }
  );
  emitOfficerStatus(req.io, officer);

  res.json({ message: `Status updated to ${newStatus}.`, officer: { currentStatus: officer.currentStatus, statusNote: officer.statusNote } });
};

// @desc    Change own password
// @route   PUT /api/officers/password
exports.changePassword = async (req, res) => {
  const officer = await Officer.findById(req.user.id).select('+password');
  if (!(await verifyPassword(req.body.currentPassword, officer.password))) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }
  officer.password = await hashPassword(v.password(req.body.newPassword, 'New password'));
  await officer.save();
  res.json({ message: 'Password updated successfully.' });
};
