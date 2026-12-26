const Office = require('../models/Office');
const Officer = require('../models/Officer');

// @desc    Get all offices (with dynamic location filtering)
// @route   GET /api/public/offices
exports.getOffices = async (req, res) => {
  try {
    // The React frontend will pass these in the URL (e.g., ?district=Guntur&mandal=Tenali)
    const { state, district, mandal, village } = req.query;
    
    // Build a dynamic search query
    let query = {};
    if (state) query['location.state'] = state;
    if (district) query['location.district'] = district;
    if (mandal) query['location.mandal'] = mandal;
    if (village) query['location.village'] = village;

    // Fetch the offices. We only select the basic info so the list loads instantly.
    const offices = await Office.find(query).select('officeName departmentMinistry officeType location');

    res.status(200).json(offices);
  } catch (error) {
    console.error('Fetch Offices Error:', error);
    res.status(500).json({ message: 'Server Error fetching offices' });
  }
};

// @desc    Get a specific office's details AND its live officer roster
// @route   GET /api/public/offices/:id
exports.getOfficeDetails = async (req, res) => {
  try {
    const officeId = req.params.id;

    // 1. Fetch the full office profile (Timings, Contact Info, etc.)
    const office = await Office.findById(officeId);
    if (!office) {
      return res.status(404).json({ message: 'Office not found' });
    }

    // 2. Fetch all officers working at this exact office
    // Sorting by rank (1 is highest) ensures the Commissioner is always at the top
    const officers = await Officer.find({ officeId }).sort({ rank: 1 });

    // 3. Group the officers by department for the frontend tabs
    // This transforms a flat list into: { "Revenue": [...], "Sanitation": [...] }
    const groupedRoster = {};
    officers.forEach(officer => {
      if (!groupedRoster[officer.department]) {
        groupedRoster[officer.department] = [];
      }
      groupedRoster[officer.department].push(officer);
    });

    // 4. Send the bundled data back to the Citizen's React app
    res.status(200).json({
      officeData: office,
      departments: groupedRoster
    });

  } catch (error) {
    console.error('Fetch Office Details Error:', error);
    res.status(500).json({ message: 'Server Error fetching office details' });
  }
};