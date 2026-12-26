const Office = require('../models/Office');
const Officer = require('../models/Officer');
const Admin = require('../models/Admin');
const v = require('../utils/validate');
const { buildOfficePayload } = require('../utils/officePayload');

// @desc    Create a new government office
// @route   POST /api/admin/offices
// @access  Super Admin
exports.createOffice = async (req, res) => {
  const office = await Office.create(buildOfficePayload(req.body));
  res.status(201).json({ message: 'Office created successfully', office });
};

// @desc    Update an existing office (full replacement of editable fields)
// @route   PUT /api/admin/offices/:id
// @access  Super Admin, or Office Admin for their own office
exports.updateOffice = async (req, res) => {
  const officeId = v.objectId(req.params.id, 'office id');

  if (req.user.role === 'office_admin' && req.user.officeId !== officeId) {
    return res.status(403).json({ message: 'You can only edit your assigned office.' });
  }

  const payload = buildOfficePayload(req.body);
  const office = await Office.findById(officeId);
  if (!office) return res.status(404).json({ message: 'Office not found' });

  office.set(payload);
  if (!payload.location.gpsCoordinates) office.set('location.gpsCoordinates', undefined);
  await office.save();

  res.json({ message: 'Office updated successfully', office });
};

// @desc    Delete a government office
// @route   DELETE /api/admin/offices/:id
// @access  Super Admin
exports.deleteOffice = async (req, res) => {
  const officeId = v.objectId(req.params.id, 'office id');

  const [officerCount, adminCount] = await Promise.all([
    Officer.countDocuments({ office: officeId }),
    Admin.countDocuments({ officeId }),
  ]);
  if (officerCount || adminCount) {
    return res.status(409).json({
      message: `This office still has ${officerCount} officer(s) and ${adminCount} admin(s) assigned. Reassign or remove them first.`,
    });
  }

  const deleted = await Office.findByIdAndDelete(officeId);
  if (!deleted) return res.status(404).json({ message: 'Office not found' });

  res.json({ message: 'Office deleted successfully' });
};

// @desc    Offices visible to the current admin (office admins see only theirs)
// @route   GET /api/admin/offices
exports.getAllOfficesAdmin = async (req, res) => {
  const filter = req.user.role === 'office_admin' ? { _id: req.user.officeId } : {};
  const offices = await Office.find(filter).sort({ 'location.district': 1, officeName: 1 }).lean();

  const counts = await Officer.aggregate([{ $group: { _id: '$office', total: { $sum: 1 } } }]);
  const byOffice = Object.fromEntries(counts.map((c) => [String(c._id), c.total]));

  res.json({
    count: offices.length,
    offices: offices.map((o) => ({ ...o, officerCount: byOffice[String(o._id)] || 0 })),
  });
};
