const { isProd } = require('../config/env');

exports.notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Express 5 forwards rejected promises from async handlers here automatically.
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.expose ? err.message : 'Something went wrong. Please try again.';
  let errors;

  if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request payload is too large.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Malformed JSON body.';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}.`;
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = 'Validation failed.';
    errors = Object.fromEntries(Object.entries(err.errors).map(([key, value]) => [key, value.message]));
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `An account with this ${field} already exists.`;
  }

  if (status >= 500) {
    console.error(`💥 ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(status).json({
    message,
    ...(errors && { errors }),
    ...(!isProd && status >= 500 && { stack: err.stack }),
  });
};
