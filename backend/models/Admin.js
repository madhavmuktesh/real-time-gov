const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Never returned by queries unless explicitly requested with .select('+password')
    password: { type: String, required: true, select: false },

    // The crucial RBAC field
    role: {
      type: String,
      enum: ['super_admin', 'office_admin'],
      required: true,
    },

    // If they are an office_admin, they are locked to this specific office
    officeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Office',
      required: function () {
        return this.role === 'office_admin';
      },
    },

    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Admin', adminSchema);
