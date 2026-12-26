const mongoose = require('mongoose');

const attendanceLogSchema = new mongoose.Schema(
  {
    officerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Officer',
      required: true,
    },
    office: { type: mongoose.Schema.Types.ObjectId, ref: 'Office' },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    checkInTime: { type: Date, required: true },
    expectedCheckOut: { type: Date, required: true },
    actualCheckOut: { type: Date },

    // Compressed JPEG data URL captured by the officer's camera. Excluded by
    // default so list queries stay fast.
    checkInPhotoUrl: { type: String, required: true, select: false },

    // Where the officer was when checking in (audit trail for the geofence)
    checkInLocation: {
      lat: { type: Number },
      lng: { type: Number },
      accuracy: { type: Number },
      distanceMeters: { type: Number },
    },

    // Free-form activity trail for the day
    comments: { type: String, default: '', maxlength: 5000 },

    autoCheckedOut: { type: Boolean, default: false },
  },
  { timestamps: true }
);

attendanceLogSchema.index({ officerId: 1, checkInTime: -1 });
// Used by the auto-checkout job to find shifts that overran
attendanceLogSchema.index({ actualCheckOut: 1, expectedCheckOut: 1 });

module.exports = mongoose.model('AttendanceLog', attendanceLogSchema);
