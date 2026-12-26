// Creates the first Super Admin.
// Usage: SEED_ADMIN_EMAIL=you@gov.in SEED_ADMIN_PASSWORD='StrongPass123' npm run seed
// If no password is supplied, a strong random one is generated and printed once.
const crypto = require('crypto');
const mongoose = require('mongoose');
const { mongoUri } = require('./config/env');
const Admin = require('./models/Admin');
const v = require('./utils/validate');
const { hashPassword } = require('./utils/password');

const seedSuperAdmin = async () => {
  try {
    const email = v.email(process.env.SEED_ADMIN_EMAIL || 'admin@gov.in');
    const password = v.password(process.env.SEED_ADMIN_PASSWORD || `${crypto.randomBytes(12).toString('base64url')}9a`);

    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB.');

    if (await Admin.exists({ email })) {
      console.log(`⚠️  An admin with email ${email} already exists. Nothing to do.`);
      return;
    }

    await Admin.create({ name: 'System Administrator', email, password: await hashPassword(password), role: 'super_admin' });

    console.log('🎉 Super Admin created.');
    console.log('----------------------------------------------------');
    console.log(`📧 Email:    ${email}`);
    if (!process.env.SEED_ADMIN_PASSWORD) console.log(`🔑 Password: ${password}   (shown once — store it safely)`);
    console.log('----------------------------------------------------');
  } catch (error) {
    console.error('❌ Error seeding Super Admin:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedSuperAdmin();
