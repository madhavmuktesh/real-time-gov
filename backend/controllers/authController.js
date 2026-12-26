const Citizen = require('../models/Citizen');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// @desc    Register a new citizen
// @route   POST /api/auth/register
exports.registerCitizen = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check if the citizen already exists
    const existingCitizen = await Citizen.findOne({ email });
    if (existingCitizen) {
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    // 2. Hash the password securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create and save the new citizen
    const citizen = new Citizen({
      name,
      email,
      password: hashedPassword
    });
    await citizen.save();

    // 4. Generate a JWT token
    const token = jwt.sign(
      { id: citizen._id, role: 'citizen' }, 
      process.env.JWT_SECRET || 'supersecretkey', 
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Citizen registered successfully',
      token,
      citizen: { id: citizen._id, name: citizen.name, email: citizen.email }
    });

  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ message: 'Server Error during registration' });
  }
};

// @desc    Login a citizen
// @route   POST /api/auth/login
exports.loginCitizen = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Find the citizen by email
    const citizen = await Citizen.findOne({ email });
    if (!citizen) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // 2. Compare the provided password with the hashed password in DB
    const isMatch = await bcrypt.compare(password, citizen.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // 3. Generate a JWT token
    const token = jwt.sign(
      { id: citizen._id, role: 'citizen' }, 
      process.env.JWT_SECRET || 'supersecretkey', 
      { expiresIn: '7d' }
    );

    res.status(200).json({
      message: 'Login successful',
      token,
      citizen: { id: citizen._id, name: citizen.name, email: citizen.email }
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server Error during login' });
  }
};