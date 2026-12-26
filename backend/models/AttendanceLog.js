const mongoose = require('mongoose');

const attendanceLogSchema = new mongoose.Schema({
  officerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Officer', 
    required: true 
  },
  date: { 
    type: Date, 
    required: true,
    default: Date.now 
  },
  checkInTime: { type: Date, required: true },
  expectedCheckOut: { type: Date, required: true },
  actualCheckOut: { type: Date },
  
  checkInPhotoUrl: { type: String, required: true }, 
  
  // Single string for flexible officer updates
  comments: { type: String, default: "" },
  
  autoCheckedOut: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('AttendanceLog', attendanceLogSchema);