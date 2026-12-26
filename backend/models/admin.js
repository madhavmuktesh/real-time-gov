const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  
  // The crucial RBAC field
  role: { 
    type: String, 
    enum: ['super_admin', 'office_admin'], 
    required: true 
  },
  
  // If they are an office_admin, they are locked to this specific ID
  officeId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Office',
    required: function() { return this.role === 'office_admin'; }
  }
}, { timestamps: true });

module.exports = mongoose.model('Admin', adminSchema);