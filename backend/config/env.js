// Centralised, validated configuration. The server refuses to boot with an
// insecure or incomplete environment instead of silently falling back.
const dotenv = require('dotenv');

dotenv.config({ quiet: true });

// Some networks hand Node an unusable resolver (e.g. 127.0.0.1), which breaks
// the SRV lookup behind mongodb+srv:// URIs. Allow overriding it.
if (process.env.DNS_SERVERS) {
  require('dns').setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()).filter(Boolean));
}

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 32) {
  console.error('❌ JWT_SECRET must be at least 32 characters long.');
  console.error("   Generate one with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"");
  process.exit(1);
}

const isProd = process.env.NODE_ENV === 'production';

const clientOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

module.exports = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientOrigins,
  frontendUrl: clientOrigins[0],
  // Number of reverse proxies in front of the app (for correct client IPs in rate limiting)
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  geofenceRadiusMeters: Number(process.env.GEOFENCE_RADIUS_M) || 100,
  // How close a citizen must be to the office to report an absent officer
  reportRadiusMeters: Number(process.env.REPORT_RADIUS_M) || 300,
  email: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
};
