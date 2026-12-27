const Office = require('../models/Office');
const Officer = require('../models/Officer');
const v = require('../utils/validate');
const { activeReportsFor } = require('../utils/absenceReports');

// Only these officer fields are ever exposed publicly (no email, password, tokens)
const PUBLIC_OFFICER_FIELDS = 'name designation department currentStatus statusNote statusUpdatedAt';
const OFFICE_LIST_FIELDS =
  'officeName departmentMinistry officeType location.state location.district location.mandal location.village location.gpsCoordinates timings.workingHours';

const optionalStr = (value, field) => (typeof value === 'string' ? v.str(value, field, { required: false, max: 100 }) : '');

// @desc    Search offices: free text + location filters
// @route   GET /api/public/offices?q=&state=&district=&mandal=&village=&type=
exports.getOffices = async (req, res) => {
  const q = optionalStr(req.query.q, 'Search');
  const filter = {};

  // Case-insensitive exact matches for location filters
  for (const [param, path] of [
    ['state', 'location.state'],
    ['district', 'location.district'],
    ['mandal', 'location.mandal'],
    ['village', 'location.village'],
    ['type', 'officeType'],
  ]) {
    const value = optionalStr(req.query[param], param);
    if (value) filter[path] = new RegExp(`^${v.escapeRegex(value)}$`, 'i');
  }

  if (q) {
    const re = new RegExp(v.escapeRegex(q), 'i');
    filter.$or = [
      { officeName: re },
      { departmentMinistry: re },
      { officeType: re },
      { 'location.district': re },
      { 'location.mandal': re },
      { 'location.village': re },
      { 'contact.postalCode': re },
    ];
  }

  const offices = await Office.find(filter).select(OFFICE_LIST_FIELDS).sort({ officeName: 1 }).limit(60).lean();

  // Attach live headcounts so citizens can see at a glance who is available
  const counts = await Officer.aggregate([
    { $match: { office: { $in: offices.map((o) => o._id) } } },
    { $group: { _id: '$office', total: { $sum: 1 }, available: { $sum: { $cond: [{ $in: ['$currentStatus', ['Working']] }, 1, 0] } } } },
  ]);
  const byOffice = Object.fromEntries(counts.map((c) => [String(c._id), c]));

  res.json(
    offices.map((o) => ({
      ...o,
      officerCount: byOffice[String(o._id)]?.total || 0,
      availableCount: byOffice[String(o._id)]?.available || 0,
    }))
  );
};

// @desc    Distinct location values to power filter dropdowns
// @route   GET /api/public/locations
exports.getLocations = async (req, res) => {
  const [states, districts, types] = await Promise.all([
    Office.distinct('location.state'),
    Office.distinct('location.district'),
    Office.distinct('officeType'),
  ]);
  const clean = (arr) => arr.filter(Boolean).sort((a, b) => a.localeCompare(b));
  res.json({ states: clean(states), districts: clean(districts), types: clean(types) });
};

// @desc    Platform-wide live counters (landing page)
// @route   GET /api/public/stats
exports.getStats = async (req, res) => {
  const [offices, officers, statusCounts] = await Promise.all([
    Office.estimatedDocumentCount(),
    Officer.countDocuments({}),
    Officer.aggregate([{ $group: { _id: '$currentStatus', count: { $sum: 1 } } }]),
  ]);
  const status = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
  res.json({ offices, officers, workingNow: status.Working || 0, onFieldDuty: status['Field Duty'] || 0 });
};

// @desc    A specific office's details AND its live officer roster
// @route   GET /api/public/offices/:id
exports.getOfficeDetails = async (req, res) => {
  const officeId = v.objectId(req.params.id, 'office id');

  const office = await Office.findById(officeId).lean();
  if (!office) return res.status(404).json({ message: 'Office not found' });

  const officers = await Officer.find({ office: officeId }).select(PUBLIC_OFFICER_FIELDS).sort({ department: 1, name: 1 }).lean();
  // Citizens at the office who say an "Available" officer is not at the desk
  const reports = await activeReportsFor(officers);
  for (const officer of officers) officer.absenceReports = reports[String(officer._id)] || null;

  // Group into { "Revenue": [...], "Sanitation": [...] } for department tabs
  const departments = {};
  for (const officer of officers) {
    (departments[officer.department] ||= []).push(officer);
  }

  res.json({ officeData: office, departments });
};
