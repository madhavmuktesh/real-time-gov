// backend/seedAdmin.js
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config();

// Import the Admin model
const Admin = require('./models/Admin');

const seedSuperAdmin = async () => {
  try {
    // 1. Connect to MongoDB
    const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/realtime_gov';
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB.');

    // 2. Check if our default admin already exists
    const adminEmail = 'admin@gov.in'; // You can change this to your email
    const existingAdmin = await Admin.findOne({ email: adminEmail });
    
    if (existingAdmin) {
      console.log('⚠️ Super Admin already exists! Run your server and log in.');
      process.exit();
    }

    // 3. Hash a temporary default password
    const plainTextPassword = 'SuperSecretPassword123!';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainTextPassword, salt);

    // 4. Create the Super Admin record
    const superAdmin = new Admin({
      name: 'System Administrator',
      email: adminEmail,
      password: hashedPassword,
      role: 'super_admin'
      // Notice we do NOT include an officeId here.
    });

    await superAdmin.save();
    
    console.log('🎉 SUCCESS! Your first Super Admin has been created.');
    console.log('----------------------------------------------------');
    console.log(`📧 Email:    ${adminEmail}`);
    console.log(`🔑 Password: ${plainTextPassword}`);
    console.log('----------------------------------------------------');
    console.log('Make sure to change this password in production!');

  } catch (error) {
    console.error('❌ Error seeding Super Admin:', error);
  } finally {
    // 5. Disconnect from the database and close the script
    await mongoose.disconnect();
    process.exit();
  }
};

// Run the function
seedSuperAdmin();