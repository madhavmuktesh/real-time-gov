const { verifyToken } = require('../utils/token');
const Admin = require('../models/Admin');
const Officer = require('../models/Officer');
const Citizen = require('../models/Citizen');

// Resolve the live account behind a token. Role and office scope are always
// read from the database, never trusted from the token, so a deleted or
// re-assigned account loses access immediately.
const resolvers = {
  citizen: async (id) => {
    const c = await Citizen.findById(id).select('_id').lean();
    return c && { id: String(c._id), role: 'citizen' };
  },
  officer: async (id) => {
    const o = await Officer.findById(id).select('office').lean();
    return o && { id: String(o._id), role: 'officer', officeId: String(o.office) };
  },
  admin: async (id) => {
    const a = await Admin.findById(id).select('role officeId').lean();
    return a && { id: String(a._id), role: a.role, officeId: a.officeId ? String(a.officeId) : undefined };
  },
};

// 1. Verify the user is logged in (has a valid, unexpired token for a live account)
exports.protect = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Not authorized. Please log in.' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  }

  const resolverKey = payload.role === 'super_admin' || payload.role === 'office_admin' ? 'admin' : payload.role;
  const resolve = resolvers[resolverKey];
  const user = resolve && (await resolve(payload.id));

  if (!user) {
    return res.status(401).json({ message: 'Account no longer exists. Please log in again.' });
  }

  req.user = user;
  next();
};

// 2. Verify the user has one of the allowed roles
exports.authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to perform this action.' });
    }
    next();
  };
