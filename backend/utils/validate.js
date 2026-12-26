// Small, dependency-free input validation helpers. Every value coming from a
// request is treated as untrusted: anything that is not a plain string (e.g. a
// `{ "$gt": "" }` NoSQL-injection object) is rejected outright.
const mongoose = require('mongoose');

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
    this.expose = true;
  }
}

const fail = (message) => {
  throw new ValidationError(message);
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Required/optional trimmed string with length bounds. */
const str = (value, field, { required = true, min = 1, max = 200 } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) fail(`${field} is required.`);
    return '';
  }
  if (typeof value !== 'string') fail(`${field} must be text.`);
  const trimmed = value.trim();
  if (required && trimmed.length < min) fail(`${field} must be at least ${min} characters.`);
  if (trimmed.length > max) fail(`${field} must be at most ${max} characters.`);
  return trimmed;
};

const email = (value, field = 'Email', opts = {}) => {
  const v = str(value, field, { max: 254, ...opts }).toLowerCase();
  if (v && !EMAIL_RE.test(v)) fail(`${field} is not a valid email address.`);
  return v;
};

/** Passwords: 8–128 chars with at least one letter and one number. */
const password = (value, field = 'Password') => {
  if (typeof value !== 'string') fail(`${field} is required.`);
  if (value.length < 8) fail(`${field} must be at least 8 characters.`);
  if (value.length > 128) fail(`${field} must be at most 128 characters.`);
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    fail(`${field} must contain at least one letter and one number.`);
  }
  return value;
};

const objectId = (value, field = 'id') => {
  if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) fail(`Invalid ${field}.`);
  return value;
};

const oneOf = (value, field, allowed) => {
  if (!allowed.includes(value)) fail(`${field} must be one of: ${allowed.join(', ')}.`);
  return value;
};

const number = (value, field, { min = -Infinity, max = Infinity, required = true } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) fail(`${field} is required.`);
    return undefined;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) fail(`${field} must be a number between ${min} and ${max}.`);
  return n;
};

const url = (value, field) => {
  const v = str(value, field, { required: false, max: 500 });
  if (!v) return '';
  try {
    const parsed = new URL(v);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
  } catch {
    fail(`${field} must be a valid http(s) URL.`);
  }
  return v;
};

/** Accepts an array or comma-separated string, returns a clean string array. */
const list = (value, field, { maxItems = 10, maxLen = 40 } = {}) => {
  if (value === undefined || value === null || value === '') return [];
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : fail(`${field} is invalid.`);
  const clean = items.map((item) => str(item, field, { required: false, max: maxLen })).filter(Boolean);
  if (clean.length > maxItems) fail(`${field} can have at most ${maxItems} entries.`);
  return clean;
};

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { ValidationError, fail, str, email, password, objectId, oneOf, number, url, list, escapeHtml, escapeRegex };
