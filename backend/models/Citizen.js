const mongoose = require('mongoose');

const citizenSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: { type: String, required: true, select: false },

    // Offices the citizen pinned for quick access on their dashboard
    favoriteOffices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Office' }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Citizen', citizenSchema);
