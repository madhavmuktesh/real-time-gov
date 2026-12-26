const Citizen = require('../models/Citizen');
const Office = require('../models/Office');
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
