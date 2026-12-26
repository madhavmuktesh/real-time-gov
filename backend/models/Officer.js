const mongoose = require('mongoose');

const OFFICER_STATUSES = ['Working', 'Field Duty', 'On Break', 'Inactive'];

const officerSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, trim: true, maxlength: 50 },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },

    // Optional until the officer accepts their invitation. Hidden by default.
    password: { type: String, select: false },

    designation: { type: String, required: true, trim: true, maxlength: 100 },
    office: { type: mongoose.Schema.Types.ObjectId, ref: 'Office', required: true },
    department: { type: String, required: true, trim: true, maxlength: 100 },
    currentStatus: {
      type: String,
      enum: OFFICER_STATUSES,
      default: 'Inactive',
    },
    // Short public note shown to citizens, e.g. "At collectorate meeting till 3 PM"
    statusNote: { type: String, trim: true, maxlength: 140, default: '' },
    statusUpdatedAt: { type: Date },

    // Invitation system (token is stored hashed, never in plain text)
    inviteToken: { type: String, select: false },
    inviteTokenExpire: { type: Date, select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

// Public roster lookups: all officers of an office grouped by department
officerSchema.index({ office: 1, department: 1, name: 1 });

officerSchema.statics.STATUSES = OFFICER_STATUSES;

module.exports = mongoose.model('Officer', officerSchema);
