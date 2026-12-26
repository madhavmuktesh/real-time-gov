const { rateLimit } = require('express-rate-limit');

const message = (text) => ({ message: text });

// Brute-force protection for credential endpoints. Successful logins do not
// count against the budget, so legitimate users are never locked out.
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: message('Too many login attempts. Please wait 15 minutes and try again.'),
});

// Account creation / invitation emails.
exports.signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: message('Too many requests. Please try again later.'),
});

// General API ceiling per IP.
exports.apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: message('Too many requests. Please slow down.'),
});
