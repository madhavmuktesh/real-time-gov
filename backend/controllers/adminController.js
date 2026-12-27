const crypto = require('crypto');
const { trusted, Types } = require('mongoose');
const Admin = require('../models/Admin');
const Officer = require('../models/Officer');
const Office = require('../models/Office');
const Citizen = require('../models/Citizen');
const AttendanceLog = require('../models/AttendanceLog');
const AbsenceReport = require('../models/AbsenceReport');
const v = require('../utils/validate');
const sendEmail = require('../utils/sendEmail');
const { hashPassword, verifyPassword } = require('../utils/password');
const { signToken } = require('../utils/token');
const { emitOfficerStatus } = require('../utils/realtime');
const { emitReportUpdate } = require('../utils/absenceReports');
const { frontendUrl, isProd } = require('../config/env');

const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

const isOfficeAdmin = (req) => req.user.role === 'office_admin';

/** Office admins may only act inside their own office. */
const assertOfficeScope = (req, officeId) => {
  if (isOfficeAdmin(req) && String(officeId) !== req.user.officeId) {
    const err = new Error('You can only manage officers in your assigned office.');
    err.status = 403;
    err.expose = true;
    throw err;
  }
};

const publicAdmin = (a) => ({
  id: String(a._id),
  name: a.name,
  email: a.email,
  role: a.role,
  officeId: a.officeId ? String(a.officeId._id || a.officeId) : undefined,
});

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Issue a fresh invitation token and email the setup link to the officer
const sendInvite = async (officer, officeName) => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  officer.inviteToken = crypto.createHash('sha256').update(rawToken).digest('hex'); // Only the hash is stored
  officer.inviteTokenExpire = new Date(Date.now() + INVITE_TTL_MS);
  await officer.save();

  const setupUrl = `${frontendUrl}/setup-password?token=${rawToken}`;
  const name = v.escapeHtml(officer.name);
  const office = v.escapeHtml(officeName || 'your office');
  const employeeId = v.escapeHtml(officer.employeeId);

  const html = `
    <div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:520px;margin:auto;padding:32px;border-radius:16px;background:#0b1020;color:#e2e8f0">
      <h2 style="margin:0 0 8px;color:#fff">Welcome to GovConnect</h2>
      <p style="color:#94a3b8;margin:0 0 24px">Real-time public service transparency</p>
      <p>Hello ${name},</p>
      <p>An administrator has registered your official account at <strong>${office}</strong>.
         Your Employee ID is <strong>${employeeId}</strong>.</p>
      <p>Click below to set your password and activate your account.</p>
      <p style="text-align:center;margin:32px 0">
        <a href="${setupUrl}" style="background:linear-gradient(135deg,#6366f1,#14b8a6);color:#fff;padding:14px 28px;text-decoration:none;border-radius:10px;font-weight:700">Activate my account</a>
      </p>
      <p style="color:#64748b;font-size:13px">This link expires in 48 hours and can only be used once. If you did not expect this email, you can safely ignore it.</p>
    </div>`;
  const text = `Hello ${officer.name},\n\nActivate your GovConnect officer account (Employee ID ${officer.employeeId}):\n${setupUrl}\n\nThis link expires in 48 hours.`;

  const delivered = await sendEmail({ email: officer.email, subject: 'Activate your GovConnect officer account', html, text });
  // In development without SMTP, hand the link back so the flow can be tested
  return { delivered, devSetupUrl: !delivered && !isProd ? setupUrl : undefined };
};

// ============================================================
// AUTH
// ============================================================

// @route   POST /api/admin/login
exports.loginAdmin = async (req, res) => {
  const email = v.email(req.body.email);
  const admin = await Admin.findOne({ email }).select('+password');

  if (!(await verifyPassword(req.body.password, admin?.password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signToken({ id: admin._id, role: admin.role, officeId: admin.officeId });
  res.json({ message: 'Admin login successful', token, user: publicAdmin(admin) });
};

// @route   GET /api/admin/me
exports.getMe = async (req, res) => {
  const admin = await Admin.findById(req.user.id).populate('officeId', 'officeName').lean();
  res.json({ user: { ...publicAdmin(admin), officeName: admin.officeId?.officeName } });
};

// @route   PUT /api/admin/password
exports.changePassword = async (req, res) => {
  const admin = await Admin.findById(req.user.id).select('+password');
  if (!(await verifyPassword(req.body.currentPassword, admin.password))) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }
  admin.password = await hashPassword(v.password(req.body.newPassword, 'New password'));
  await admin.save();
  res.json({ message: 'Password updated successfully.' });
};

// ============================================================
// DASHBOARD
// ============================================================

// @route   GET /api/admin/stats
exports.getStats = async (req, res) => {
  const officerFilter = isOfficeAdmin(req) ? { office: req.user.officeId } : {};
  const officerIds = isOfficeAdmin(req) ? await Officer.find(officerFilter).distinct('_id') : null;
  const logFilter = { checkInTime: trusted({ $gte: startOfToday() }), ...(officerIds && { officerId: trusted({ $in: officerIds }) }) };

  const reportFilter = { state: 'open', ...(isOfficeAdmin(req) && { office: req.user.officeId }) };
  const [offices, officers, pendingInvites, citizens, statusCounts, checkInsToday, recent, openReports] = await Promise.all([
    isOfficeAdmin(req) ? 1 : Office.estimatedDocumentCount(),
    Officer.countDocuments(officerFilter),
    Officer.countDocuments({ ...officerFilter, password: trusted({ $exists: false }) }),
    isOfficeAdmin(req) ? null : Citizen.estimatedDocumentCount(),
    Officer.aggregate([{ $match: isOfficeAdmin(req) ? { office: new Types.ObjectId(req.user.officeId) } : {} }, { $group: { _id: '$currentStatus', count: { $sum: 1 } } }]),
    AttendanceLog.countDocuments(logFilter),
    AttendanceLog.find(logFilter).sort({ checkInTime: -1 }).limit(8).populate('officerId', 'name designation department').lean(),
    AbsenceReport.countDocuments(reportFilter),
  ]);

  const status = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
  res.json({
    offices,
    officers,
    pendingInvites,
    citizens,
    checkInsToday,
    openReports,
    status: {
      Working: status.Working || 0,
      'Field Duty': status['Field Duty'] || 0,
      'On Break': status['On Break'] || 0,
      Inactive: status.Inactive || 0,
    },
    recentCheckIns: recent,
  });
};

// ============================================================
// ADMIN USER MANAGEMENT (Super Admin)
// ============================================================

// @route   POST /api/admin/users
exports.createAdmin = async (req, res) => {
  const name = v.str(req.body.name, 'Name', { min: 2, max: 100 });
  const email = v.email(req.body.email);
  const password = v.password(req.body.password, 'Temporary password');
  const role = v.oneOf(req.body.role, 'Role', ['super_admin', 'office_admin']);
  let officeId;

  if (role === 'office_admin') {
    officeId = v.objectId(req.body.officeId, 'office');
    if (!(await Office.exists({ _id: officeId }))) v.fail('Selected office does not exist.');
  }

  if (await Admin.exists({ email })) {
    return res.status(409).json({ message: 'An admin with this email already exists.' });
  }

  const admin = await Admin.create({ name, email, password: await hashPassword(password), role, officeId });
  res.status(201).json({ message: `${role === 'super_admin' ? 'Super admin' : 'Office admin'} created successfully.`, admin: publicAdmin(admin) });
};

// @route   GET /api/admin/users
exports.listAdmins = async (req, res) => {
  const admins = await Admin.find().populate('officeId', 'officeName').sort({ role: -1, name: 1 }).lean();
  res.json({
    admins: admins.map((a) => ({ ...publicAdmin(a), officeName: a.officeId?.officeName, lastLoginAt: a.lastLoginAt, createdAt: a.createdAt })),
  });
};

// @route   DELETE /api/admin/users/:id
exports.deleteAdmin = async (req, res) => {
  const id = v.objectId(req.params.id, 'admin id');
  if (id === req.user.id) v.fail('You cannot delete your own account.');

  const target = await Admin.findById(id);
  if (!target) return res.status(404).json({ message: 'Admin not found.' });

  if (target.role === 'super_admin' && (await Admin.countDocuments({ role: 'super_admin' })) <= 1) {
    v.fail('Cannot delete the last super admin.');
  }

  await target.deleteOne();
  res.json({ message: 'Admin removed.' });
};

// ============================================================
// OFFICER MANAGEMENT
// ============================================================

// @route   POST /api/admin/officers/invite
exports.inviteOfficer = async (req, res) => {
  const employeeId = v.str(req.body.employeeId, 'Employee ID', { min: 2, max: 50 });
  const name = v.str(req.body.name, 'Name', { min: 2, max: 100 });
  const email = v.email(req.body.email, 'Work email');
  const designation = v.str(req.body.designation, 'Designation', { max: 100 });
  const department = v.str(req.body.department, 'Department', { max: 100 });
  // Office admins always invite into their own office, whatever the client sends
  const office = isOfficeAdmin(req) ? req.user.officeId : v.objectId(req.body.office, 'office');

  const officeDoc = await Office.findById(office).select('officeName').lean();
  if (!officeDoc) v.fail('Selected office does not exist.');

  if (await Officer.exists({ $or: [{ employeeId }, { email }] })) {
    return res.status(409).json({ message: 'An officer with this Employee ID or email already exists.' });
  }

  const officer = new Officer({ employeeId, name, email, designation, department, office });
  try {
    const result = await sendInvite(officer, officeDoc.officeName);
    res.status(201).json({
      message: result.delivered ? `Invitation sent to ${email}.` : 'Officer created. Email is not configured, so use the setup link below.',
      officerId: officer._id,
      devSetupUrl: result.devSetupUrl,
    });
  } catch (err) {
    // Do not leave behind an officer who never received their invite
    await Officer.deleteOne({ _id: officer._id });
    throw err;
  }
};

// @route   POST /api/admin/officers/:id/resend-invite
exports.resendInvite = async (req, res) => {
  const id = v.objectId(req.params.id, 'officer id');
  const officer = await Officer.findById(id).select('+password').populate('office', 'officeName');
  if (!officer) return res.status(404).json({ message: 'Officer not found.' });
  assertOfficeScope(req, officer.office._id);
  if (officer.password) v.fail('This officer has already activated their account.');

  const officeName = officer.office.officeName;
  officer.office = officer.office._id;
  const result = await sendInvite(officer, officeName);
  res.json({ message: result.delivered ? `Invitation re-sent to ${officer.email}.` : 'New setup link generated.', devSetupUrl: result.devSetupUrl });
};

// @route   GET /api/admin/officers?q=&office=&status=
exports.listOfficers = async (req, res) => {
  const filter = {};
  if (isOfficeAdmin(req)) filter.office = req.user.officeId;
  else if (req.query.office) filter.office = v.objectId(req.query.office, 'office');

  if (req.query.status) filter.currentStatus = v.oneOf(req.query.status, 'Status', Officer.STATUSES);

  const q = typeof req.query.q === 'string' ? v.str(req.query.q, 'Search', { required: false, max: 100 }) : '';
  if (q) {
    const re = new RegExp(v.escapeRegex(q), 'i');
    filter.$or = [{ name: re }, { employeeId: re }, { email: re }, { designation: re }, { department: re }];
  }

  const officers = await Officer.find(filter).select('+password').populate('office', 'officeName location.district').sort({ name: 1 }).limit(500).lean();

  res.json({
    officers: officers.map(({ password, ...o }) => ({ ...o, activated: Boolean(password) })),
  });
};

// @route   PUT /api/admin/officers/:id
exports.updateOfficer = async (req, res) => {
  const id = v.objectId(req.params.id, 'officer id');
  const officer = await Officer.findById(id);
  if (!officer) return res.status(404).json({ message: 'Officer not found.' });
  assertOfficeScope(req, officer.office);

  // Explicit allow-list: passwords, tokens and statuses can never be set here
  const updates = {
    name: v.str(req.body.name, 'Name', { min: 2, max: 100 }),
    designation: v.str(req.body.designation, 'Designation', { max: 100 }),
    department: v.str(req.body.department, 'Department', { max: 100 }),
  };
  if (req.body.office !== undefined && !isOfficeAdmin(req)) {
    updates.office = v.objectId(req.body.office, 'office');
    if (!(await Office.exists({ _id: updates.office }))) v.fail('Selected office does not exist.');
  }

  const movedOffice = updates.office && String(updates.office) !== String(officer.office);
  officer.set(updates);
  if (movedOffice) {
    officer.currentStatus = 'Inactive';
    officer.statusNote = '';
  }
  await officer.save();

  res.json({ message: 'Officer updated.', officer });
};

// @route   DELETE /api/admin/officers/:id
exports.deleteOfficer = async (req, res) => {
  const id = v.objectId(req.params.id, 'officer id');
  const officer = await Officer.findById(id);
  if (!officer) return res.status(404).json({ message: 'Officer not found.' });
  assertOfficeScope(req, officer.office);

  await officer.deleteOne();
  // Remove them from any live roster immediately
  officer.currentStatus = 'Inactive';
  emitOfficerStatus(req.io, officer);

  res.json({ message: 'Officer removed.' });
};

// ============================================================
// ATTENDANCE
// ============================================================

// @route   GET /api/admin/attendance?date=YYYY-MM-DD&office=
exports.listAttendance = async (req, res) => {
  let day = startOfToday();
  if (req.query.date) {
    if (typeof req.query.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(req.query.date)) v.fail('Date must be YYYY-MM-DD.');
    day = new Date(`${req.query.date}T00:00:00`);
  }
  const next = new Date(day.getTime() + 24 * 60 * 60 * 1000);

  const filter = { checkInTime: trusted({ $gte: day, $lt: next }) };
  const officeId = isOfficeAdmin(req) ? req.user.officeId : req.query.office ? v.objectId(req.query.office, 'office') : null;
  if (officeId) filter.office = officeId;

  const logs = await AttendanceLog.find(filter)
    .sort({ checkInTime: -1 })
    .populate('officerId', 'name employeeId designation department')
    .populate('office', 'officeName')
    .limit(500)
    .lean();

  res.json({ logs });
};

// @route   GET /api/admin/attendance/:id/photo
exports.getAttendancePhoto = async (req, res) => {
  const id = v.objectId(req.params.id, 'log id');
  const log = await AttendanceLog.findById(id).select('+checkInPhotoUrl officerId office').lean();
  if (!log) return res.status(404).json({ message: 'Attendance record not found.' });

  const officeId = log.office || (await Officer.findById(log.officerId).select('office').lean())?.office;
  assertOfficeScope(req, officeId);

  res.json({ photo: log.checkInPhotoUrl });
};

// ============================================================
// CITIZEN "NOT AT DESK" REPORTS
// ============================================================

// @route   GET /api/admin/reports?state=open|confirmed|dismissed|all
exports.listReports = async (req, res) => {
  const state = v.oneOf(req.query.state || 'open', 'State', ['open', 'confirmed', 'dismissed', 'all']);
  const filter = {};
  if (state !== 'all') filter.state = state;
  if (isOfficeAdmin(req)) filter.office = req.user.officeId;
  else if (req.query.office) filter.office = v.objectId(req.query.office, 'office');

  const reports = await AbsenceReport.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('officer', 'name designation department employeeId currentStatus')
    .populate('office', 'officeName')
    .populate('citizen', 'name')
    .populate('reviewedBy', 'name')
    .lean();

  res.json({ reports });
};

// @route   PUT /api/admin/reports/:id   { state: 'confirmed' | 'dismissed', reviewNote }
exports.reviewReport = async (req, res) => {
  const id = v.objectId(req.params.id, 'report id');
  const state = v.oneOf(req.body.state, 'Decision', ['confirmed', 'dismissed']);
  const reviewNote = v.str(req.body.reviewNote, 'Review note', { required: false, max: 280 });

  const report = await AbsenceReport.findById(id);
  if (!report) return res.status(404).json({ message: 'Report not found.' });
  assertOfficeScope(req, report.office);

  report.state = state;
  report.reviewNote = reviewNote;
  report.reviewedBy = req.user.id;
  report.reviewedAt = new Date();
  await report.save();

  // A dismissed report disappears from the public board straight away
  const officer = await Officer.findById(report.officer).select('office currentStatus statusUpdatedAt').lean();
  if (officer) await emitReportUpdate(req.io, officer);

  res.json({ message: state === 'confirmed' ? 'Report confirmed.' : 'Report dismissed.', report });
};
