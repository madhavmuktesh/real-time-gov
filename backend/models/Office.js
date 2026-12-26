const mongoose = require('mongoose');

const officeSchema = new mongoose.Schema({
  // 1. Basic Office Information
  officeName: { type: String, required: true, trim: true, maxlength: 150 },
  departmentMinistry: { type: String, required: true },
  officeType: { type: String, required: true }, // e.g., Municipal, Revenue
  officeDescription: { type: String },
  jurisdiction: { type: String }, // Area Covered

  // 2. Contact Information
  contact: {
    officeAddress: { type: String, required: true },
    postalCode: { type: String, required: true },
    phoneNumbers: [{ type: String }], // Array handles multiple numbers
    faxNumber: { type: String },
    officialEmail: { type: String },
    websiteUrl: { type: String },
    socialMediaLinks: {
      twitter: { type: String },
      facebook: { type: String }
    }
  },

  // 3. Location Details
  location: {
    state: { type: String, required: true },
    district: { type: String, required: true },
    mandal: { type: String, required: true },
    village: { type: String, required: true },
    gpsCoordinates: {
      lat: { type: Number },
      lng: { type: Number }
    },
    googleMapsLocation: { type: String }
  },

  // 4. Office Timings
  timings: {
    workingHours: { type: String, default: "09:00 AM - 05:00 PM" },
    lunchBreakTiming: { type: String, default: "01:00 PM - 02:00 PM" },
    weeklyHolidays: { type: [String], default: ["Sunday", "Second Saturday"] },
    publicHolidaysInfo: { type: String } // Can be a URL or text reference
  }
}, { timestamps: true });

// Indexing the nested location fields for lightning-fast citizen searches
officeSchema.index({ 
  'location.state': 1, 
  'location.district': 1, 
  'location.mandal': 1, 
  'location.village': 1 
});

// Free-text search for citizens (office name, department, place names)
officeSchema.index({ officeName: 1 });

module.exports = mongoose.model('Office', officeSchema);