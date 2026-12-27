const mongoose = require('mongoose');

// A citizen, standing at the office, reports that an officer shown as
// "Available" is not actually at the desk. This closes the gap between a
// morning GPS check-in and where the officer really is during the day.
const absenceReportSchema = new mongoose.Schema(
  {
    officer: { type: mongoose.Schema.Types.ObjectId, ref: 'Officer', required: true },
    office: { type: mongoose.Schema.Types.ObjectId, ref: 'Office', required: true },
    citizen: { type: mongoose.Schema.Types.ObjectId, ref: 'Citizen', required: true },

    // What the public board claimed at the moment of the report
    statusShown: { type: String, required: true },
    note: { type: String, trim: true, maxlength: 280, default: '' },
    // How far the citizen was from the office's GPS point (proof they were there)
    distanceMeters: { type: Number, required: true },

    state: { type: String, enum: ['open', 'confirmed', 'dismissed'], default: 'open' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
    reviewNote: { type: String, trim: true, maxlength: 280, default: '' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

absenceReportSchema.index({ officer: 1, createdAt: -1 });
absenceReportSchema.index({ office: 1, state: 1, createdAt: -1 });
absenceReportSchema.index({ citizen: 1, createdAt: -1 });

module.exports = mongoose.model('AbsenceReport', absenceReportSchema);
