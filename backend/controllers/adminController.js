const Admin = require('../models/Admin');
const Officer = require('../models/Officer');
const jwt = require('jsonwebtoken');
const crypto = require('crypto'); // Built into Node.js!
const sendEmail = require('../utils/sendEmail');
const bcrypt = require('bcrypt');
const Office = require('../models/Office'); // 

// @desc    Register a new Admin (Super Admin or Office Admin)
// @route   POST /api/admin/users
// @access  Private (Only Super Admins should be able to trigger this)
exports.createAdmin = async (req, res) => {
  try {
    const { name, email, password, role, officeId } = req.body;

    // 1. Strict Validation: Office Admins MUST be tied to an office
    if (role === 'office_admin' && !officeId) {
      return res.status(400).json({ message: 'Office Admins must be assigned a specific officeId.' });
    }

    // 2. Check for duplicates
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({ message: 'Admin email already exists.' });
    }

    // 3. Hash the password securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Create the admin record
    const newAdmin = new Admin({
      name,
      email,
      password: hashedPassword,
      role,
      officeId: role === 'office_admin' ? officeId : undefined
    });

    await newAdmin.save();

    res.status(201).json({
      message: `${role} created successfully.`,
      admin: { id: newAdmin._id, name: newAdmin.name, role: newAdmin.role }
    });

  } catch (error) {
    console.error('Create Admin Error:', error);
    res.status(500).json({ message: 'Server Error during admin creation' });
  }
};

// @desc    Login Admin and issue scope-aware JWT
// @route   POST /api/admin/login
// @access  Public
exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Verify the admin exists
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // 2. Verify the password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // 3. Generate the Scope-Aware JWT
    // This injects their exact role and assigned office right into the token
    const token = jwt.sign(
      { 
        id: admin._id, 
        role: admin.role, 
        officeId: admin.officeId // This will be undefined for Super Admins, which is perfect
      }, 
      process.env.JWT_SECRET || 'supersecretkey', 
      { expiresIn: '12h' } // Admins get a 12-hour session
    );

    res.status(200).json({
      message: 'Admin login successful',
      token,
      admin: { 
        id: admin._id, 
        name: admin.name, 
        role: admin.role, 
        officeId: admin.officeId 
      }
    });

  } catch (error) {
    console.error('Admin Login Error:', error);
    res.status(500).json({ message: 'Server Error during login' });
  }
};

exports.inviteOfficer = async (req, res) => {
  try {
    const { employeeId, name, email, designation, office, department } = req.body;

    // 1. Check if the officer already exists
    const existingOfficer = await Officer.findOne({ $or: [{ employeeId }, { email }] });
    if (existingOfficer) {
      return res.status(400).json({ message: 'Officer with this ID or Email already exists.' });
    }

    // 2. Generate a secure, random token
    const rawToken = crypto.randomBytes(32).toString('hex');
    
    // Hash the token before saving it to the database for security
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    
    // Set expiration to 24 hours from now
    const tokenExpire = Date.now() + 24 * 60 * 60 * 1000;

    // 3. Create the new Officer without a password
    const officer = await Officer.create({
      employeeId,
      name,
      email,
      designation,
      office,
      department,
      inviteToken: hashedToken,
      inviteTokenExpire: tokenExpire
    });

    // 4. Construct the Setup URL for the email
    // We send the RAW token in the email, not the hashed one!
    const setupUrl = `${process.env.FRONTEND_URL}/setup-password?token=${rawToken}`;

    // 5. Create the HTML email template
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-w-md; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
        <h2 style="color: #0f172a;">Welcome to GovConnect</h2>
        <p style="color: #475569; font-size: 16px;">Hello ${name},</p>
        <p style="color: #475569; font-size: 16px;">An administrator has registered your official account. Please click the button below to set up your secure password and activate your account.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${setupUrl}" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Set Up Password</a>
        </div>
        <p style="color: #64748b; font-size: 14px;"><em>Note: This link will expire in 24 hours. If you did not expect this invitation, please ignore this email.</em></p>
      </div>
    `;

    // 6. Send the email using your utility
    await sendEmail({
      email: officer.email,
      subject: 'Action Required: Set up your GovConnect Officer Account',
      html: emailHtml
    });

    res.status(201).json({ 
      message: 'Officer registered and invitation email sent successfully!',
      officerId: officer._id
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error while inviting officer.' });
  }
};

exports.createOffice = async (req, res) => {
  try {
    console.log('Incoming office payload:', JSON.stringify(req.body, null, 2));

    const {
      officeName,
      departmentMinistry,
      officeType,
      officeDescription,
      jurisdiction,
      contact = {},
      location = {},
      timings = {},
    } = req.body;

    if (
      !officeName ||
      !departmentMinistry ||
      !officeType ||
      !contact.officeAddress ||
      !contact.postalCode ||
      !location.state ||
      !location.mandal ||
      !location.village
    ) {
      return res.status(400).json({
        message:
          'Missing required fields: officeName, departmentMinistry, officeType, contact.officeAddress, contact.postalCode, location.state, location.mandal, location.village',
      });
    }

    const newOffice = await Office.create({
      officeName,
      departmentMinistry,
      officeType,
      officeDescription,
      jurisdiction,
      contact: {
        officeAddress: contact.officeAddress,
        postalCode: contact.postalCode,
        phoneNumbers: Array.isArray(contact.phoneNumbers) ? contact.phoneNumbers : [],
        faxNumber: contact.faxNumber || '',
        officialEmail: contact.officialEmail || '',
        websiteUrl: contact.websiteUrl || '',
        socialMediaLinks: {
          twitter: contact.socialMediaLinks?.twitter || '',
          facebook: contact.socialMediaLinks?.facebook || '',
        },
      },
      location: {
        state: location.state,
        district: location.district || '',
        mandal: location.mandal,
        village: location.village,
        gpsCoordinates: {
          lat:
            location.gpsCoordinates?.lat !== undefined &&
            location.gpsCoordinates?.lat !== null &&
            location.gpsCoordinates?.lat !== ''
              ? Number(location.gpsCoordinates.lat)
              : undefined,
          lng:
            location.gpsCoordinates?.lng !== undefined &&
            location.gpsCoordinates?.lng !== null &&
            location.gpsCoordinates?.lng !== ''
              ? Number(location.gpsCoordinates.lng)
              : undefined,
        },
        googleMapsLocation: location.googleMapsLocation || '',
      },
      timings: {
        workingHours: timings.workingHours || '09:00 AM - 05:00 PM',
        lunchBreakTiming: timings.lunchBreakTiming || '01:00 PM - 02:00 PM',
        weeklyHolidays: Array.isArray(timings.weeklyHolidays)
          ? timings.weeklyHolidays
          : ['Sunday', 'Second Saturday'],
        publicHolidaysInfo: timings.publicHolidaysInfo || '',
      },
    });

    return res.status(201).json({
      message: 'Office created successfully',
      office: newOffice,
    });
  } catch (error) {
    console.error('Error creating office:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation failed',
        errors: Object.fromEntries(
          Object.entries(error.errors).map(([key, value]) => [key, value.message])
        ),
      });
    }

    return res.status(500).json({
      message: 'Server Error while creating office',
    });
  }
};