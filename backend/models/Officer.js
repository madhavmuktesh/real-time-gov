const mongoose = require('mongoose');

const officerSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true }, // Added email for the invite!
  
  // Make password optional by removing `required: true`
  password: { type: String }, 
  
  designation: { type: String, required: true },
  office: { type: mongoose.Schema.Types.ObjectId, ref: 'Office', required: true },
  department: { type: String, required: true },
  currentStatus: { 
    type: String, 
    enum: ['Working', 'Field Duty', 'Inactive'], 
    default: 'Inactive' 
  },
  
  // NEW: Fields for the invite system
  inviteToken: { type: String },
  inviteTokenExpire: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Officer', officerSchema);