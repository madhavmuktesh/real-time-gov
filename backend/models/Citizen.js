const mongoose = require('mongoose');

const citizenSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true
  },
  password: { type: String, required: true }
  
  // All location fields have been removed. 
  // The citizen's selected city will be handled purely in the React frontend state.
}, { timestamps: true });

module.exports = mongoose.model('Citizen', citizenSchema);