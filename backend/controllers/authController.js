const { trusted } = require('mongoose');
const Citizen = require('../models/Citizen');
const Office = require('../models/Office');
const Officer = require('../models/Officer');
const AbsenceReport = require('../models/AbsenceReport');
const { calculateDistance } = require('../utils/distanceCalc');
const { REPORT_WINDOW_MS, emitReportUpdate } = require('../utils/absenceReports');
const { reportRadiusMeters } = require('../config/env');
const v = require('../utils/validate');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signToken } = require('../utils/token');

const toPublic = (c) => ({ id: String(c._id), name: c.name, email: c.email, role: 'citizen' });

// @desc    Register a new citizen (and sign them in)
// @route   POST /api/auth/register
exports.registerCitizen = async (req, res) => {
  const name = v.str(req.body.name, 'Name', { min: 2, max: 100 });
  const email = v.email(req.body.email);
  const password = v.password(req.body.password);

  if (await Citizen.exists({ email })) {
    return res.status(409).json({ message: 'This email is already registered. Try logging in instead.' });
  }

  const citizen = await Citizen.create({ name, email, password: await hashPassword(password) });
  const token = signToken({ id: citizen._id, role: 'citizen' });

  res.status(201).json({ message: 'Account created successfully.', token, user: toPublic(citizen) });
};

// @desc    Login a citizen
// @route   POST /api/auth/login
exports.loginCitizen = async (req, res) => {
  const email = v.email(req.body.email);
  const citizen = await Citizen.findOne({ email }).select('+password');

  if (!(await verifyPassword(req.body.password, citizen?.password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = signToken({ id: citizen._id, role: 'citizen' });
  res.json({ message: 'Login successful', token, user: toPublic(citizen) });
};

// @desc    Current citizen profile
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  const citizen = await Citizen.findById(req.user.id).lean();
  res.json({ user: toPublic(citizen), favoriteOffices: (citizen.favoriteOffices || []).map(String) });
};

// @desc    List favourite offices (with basic details)
// @route   GET /api/auth/favorites
exports.getFavorites = async (req, res) => {
  const citizen = await Citizen.findById(req.user.id)
    .populate('favoriteOffices', 'officeName departmentMinistry officeType location.district location.mandal location.village')
    .lean();
  res.json({ offices: (citizen.favoriteOffices || []).filter(Boolean) });
};

// @desc    Toggle an office in the citizen's favourites
// @route   PUT /api/auth/favorites/:officeId
exports.toggleFavorite = async (req, res) => {
  const officeId = v.objectId(req.params.officeId, 'office id');
  if (!(await Office.exists({ _id: officeId }))) {
    return res.status(404).json({ message: 'Office not found.' });
  }

  const citizen = await Citizen.findById(req.user.id);
  const index = citizen.favoriteOffices.findIndex((id) => String(id) === officeId);
  if (index >= 0) {
    citizen.favoriteOffices.splice(index, 1);
  } else {
    if (citizen.favoriteOffices.length >= 25) v.fail('You can pin up to 25 offices.');
    citizen.favoriteOffices.push(officeId);
  }
  await citizen.save();

  res.json({ favorite: index < 0, favoriteOffices: citizen.favoriteOffices.map(String) });
};

// @desc    Change password
// @route   PUT /api/auth/password
exports.changePassword = async (req, res) => {
  const citizen = await Citizen.findById(req.user.id).select('+password');
  if (!(await verifyPassword(req.body.currentPassword, citizen.password))) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }
  citizen.password = await hashPassword(v.password(req.body.newPassword, 'New password'));
  await citizen.save();
  res.json({ message: 'Password updated successfully.' });
};

// @desc    Report that an officer shown as Available is not at the desk.
//          The citizen must be at the office: their location is checked
//          against the office's GPS point, as officers' check-ins are.
// @route   POST /api/auth/reports
exports.reportAbsence = async (req, res) => {
  const officerId = v.objectId(req.body.officerId, 'officer id');
  const lat = v.number(req.body.lat, 'Latitude', { min: -90, max: 90 });
  const lng = v.number(req.body.lng, 'Longitude', { min: -180, max: 180 });
  const note = v.str(req.body.note, 'Note', { required: false, max: 280 });

  const officer = await Officer.findById(officerId).populate('office', 'location.gpsCoordinates');
  if (!officer) return res.status(404).json({ message: 'Officer not found.' });
  if (officer.currentStatus !== 'Working') {
    return res.status(409).json({ message: 'This officer is not shown as available, so there is nothing to report.' });
  }

  const gps = officer.office?.location?.gpsCoordinates;
  if (gps?.lat == null || gps?.lng == null) {
    return res.status(409).json({ message: 'This office has no GPS location on record, so reports cannot be verified.' });
  }
  const distanceMeters = Math.round(calculateDistance(lat, lng, gps.lat, gps.lng));
  if (distanceMeters > reportRadiusMeters) {
    return res.status(403).json({
      message: `You need to be at the office to report this. You appear to be ${distanceMeters >= 1000 ? `${(distanceMeters / 1000).toFixed(1)} km` : `${distanceMeters} m`} away.`,
    });
  }

  // One report per officer per citizen until the officer updates their status
  const since = new Date(Math.max(Date.now() - REPORT_WINDOW_MS, new Date(officer.statusUpdatedAt || 0).getTime()));
  if (await AbsenceReport.exists({ citizen: req.user.id, officer: officer._id, createdAt: trusted({ $gte: since }) })) {
    return res.status(409).json({ message: 'You have already reported this officer. Thank you, it is on record.' });
  }
  const today = await AbsenceReport.countDocuments({ citizen: req.user.id, createdAt: trusted({ $gte: new Date(Date.now() - 24 * 3600e3) }) });
  if (today >= 5) return res.status(429).json({ message: 'You can file up to 5 reports a day.' });

  await AbsenceReport.create({
    officer: officer._id,
    office: officer.office._id,
    citizen: req.user.id,
    statusShown: officer.currentStatus,
    note,
    distanceMeters,
  });
  await emitReportUpdate(req.io, officer);

  res.status(201).json({ message: 'Thank you. Other citizens and the office administrator can now see your report.' });
};
