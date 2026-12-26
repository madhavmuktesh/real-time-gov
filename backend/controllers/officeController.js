// backend/controllers/officeController.js
const Office = require('../models/Office');

// @desc    Create a new government office (Admin Only)
// @route   POST /api/admin/offices
exports.createOffice = async (req, res) => {
  try {
    console.log('Incoming office payload:', JSON.stringify(req.body, null, 2));

    const {
      officeName,
      departmentMinistry,
      officeType,
      officeDescription,
      jurisdiction,
      contact = {},
      location = {},
      timings = {},
    } = req.body;

    if (
      !officeName ||
      !departmentMinistry ||
      !officeType ||
      !contact.officeAddress ||
      !contact.postalCode ||
      !location.state ||
      !location.district ||
      !location.mandal ||
      !location.village
    ) {
      return res.status(400).json({
        message:
          'Missing required fields: officeName, departmentMinistry, officeType, contact.officeAddress, contact.postalCode, location.state, location.district, location.mandal, location.village',
      });
    }

    const newOffice = await Office.create({
      officeName,
      departmentMinistry,
      officeType,
      officeDescription,
      jurisdiction,
      contact: {
        officeAddress: contact.officeAddress,
        postalCode: contact.postalCode,
        phoneNumbers: Array.isArray(contact.phoneNumbers) ? contact.phoneNumbers : [],
        faxNumber: contact.faxNumber || '',
        officialEmail: contact.officialEmail || '',
        websiteUrl: contact.websiteUrl || '',
        socialMediaLinks: {
          twitter: contact.socialMediaLinks?.twitter || '',
          facebook: contact.socialMediaLinks?.facebook || '',
        },
      },
      location: {
        state: location.state,
        district: location.district,
        mandal: location.mandal,
        village: location.village,
        gpsCoordinates: {
          lat:
            location.gpsCoordinates?.lat !== undefined &&
            location.gpsCoordinates?.lat !== null &&
            location.gpsCoordinates?.lat !== ''
              ? Number(location.gpsCoordinates.lat)
              : undefined,
          lng:
            location.gpsCoordinates?.lng !== undefined &&
            location.gpsCoordinates?.lng !== null &&
            location.gpsCoordinates?.lng !== ''
              ? Number(location.gpsCoordinates.lng)
              : undefined,
        },
        googleMapsLocation: location.googleMapsLocation || '',
      },
      timings: {
        workingHours: timings.workingHours || '09:00 AM - 05:00 PM',
        lunchBreakTiming: timings.lunchBreakTiming || '01:00 PM - 02:00 PM',
        weeklyHolidays: Array.isArray(timings.weeklyHolidays)
          ? timings.weeklyHolidays
          : ['Sunday', 'Second Saturday'],
        publicHolidaysInfo: timings.publicHolidaysInfo || '',
      },
    });

    res.status(201).json({
      message: 'Office created successfully',
      office: newOffice,
    });
  } catch (error) {
    console.error('Create Office Error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation failed',
        errors: Object.fromEntries(
          Object.entries(error.errors).map(([key, value]) => [key, value.message])
        ),
      });
    }

    res.status(500).json({ message: 'Server Error while creating office' });
  }
};

// @desc    Update an existing office
// @route   PUT /api/admin/offices/:id
exports.updateOffice = async (req, res) => {
  try {
    const targetOfficeId = req.params.id;

    if (
      req.user.role === 'office_admin' &&
      String(req.user.officeId) !== String(targetOfficeId)
    ) {
      return res.status(403).json({
        message: 'Access Denied. You can only edit your assigned office.',
      });
    }

    const updatedOffice = await Office.findByIdAndUpdate(
      targetOfficeId,
      req.body,
      {
        new: true,
        runValidators: true,
        context: 'query',
      }
    );

    if (!updatedOffice) {
      return res.status(404).json({ message: 'Office not found' });
    }

    res.status(200).json({
      message: 'Office updated successfully',
      office: updatedOffice,
    });
  } catch (error) {
    console.error('Update Office Error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation failed',
        errors: Object.fromEntries(
          Object.entries(error.errors).map(([key, value]) => [key, value.message])
        ),
      });
    }

    res.status(500).json({ message: 'Server Error while updating office' });
  }
};

// @desc    Delete a government office
// @route   DELETE /api/admin/offices/:id
exports.deleteOffice = async (req, res) => {
  try {
    const officeId = req.params.id;

    const deletedOffice = await Office.findByIdAndDelete(officeId);

    if (!deletedOffice) {
      return res.status(404).json({ message: 'Office not found' });
    }

    res.status(200).json({ message: 'Office deleted successfully' });
  } catch (error) {
    console.error('Delete Office Error:', error);
    res.status(500).json({ message: 'Server Error while deleting office' });
  }
};

// @desc    Get all offices for Admin Dashboard
// @route   GET /api/admin/offices
exports.getAllOfficesAdmin = async (req, res) => {
  try {
    const offices = await Office.find().sort({
      'location.district': 1,
      officeName: 1,
    });

    res.status(200).json({
      count: offices.length,
      offices,
    });
  } catch (error) {
    console.error('Admin Fetch Offices Error:', error);
    res.status(500).json({ message: 'Server Error fetching offices for admin' });
  }
};