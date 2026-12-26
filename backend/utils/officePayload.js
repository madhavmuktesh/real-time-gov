// Builds a clean, validated Office document from an untrusted request body.
// Only known fields are copied, so clients can never inject unexpected keys.
const v = require('./validate');

const buildOfficePayload = (body = {}) => {
  const contact = body.contact || {};
  const location = body.location || {};
  const timings = body.timings || {};
  const gps = location.gpsCoordinates || {};
  const social = contact.socialMediaLinks || {};

  const lat = v.number(gps.lat, 'Latitude', { min: -90, max: 90, required: false });
  const lng = v.number(gps.lng, 'Longitude', { min: -180, max: 180, required: false });
  if ((lat === undefined) !== (lng === undefined)) v.fail('Provide both latitude and longitude, or neither.');

  const postalCode = v.str(contact.postalCode, 'Postal code', { max: 10 });
  if (!/^[A-Za-z0-9 -]{3,10}$/.test(postalCode)) v.fail('Postal code is invalid.');

  return {
    officeName: v.str(body.officeName, 'Office name', { min: 3, max: 150 }),
    departmentMinistry: v.str(body.departmentMinistry, 'Department / Ministry', { max: 150 }),
    officeType: v.str(body.officeType, 'Office type', { max: 80 }),
    officeDescription: v.str(body.officeDescription, 'Description', { required: false, max: 1000 }),
    jurisdiction: v.str(body.jurisdiction, 'Jurisdiction', { required: false, max: 200 }),
    contact: {
      officeAddress: v.str(contact.officeAddress, 'Office address', { min: 5, max: 400 }),
      postalCode,
      phoneNumbers: v.list(contact.phoneNumbers, 'Phone numbers', { maxItems: 5, maxLen: 20 }),
      faxNumber: v.str(contact.faxNumber, 'Fax number', { required: false, max: 20 }),
      officialEmail: contact.officialEmail ? v.email(contact.officialEmail, 'Official email') : '',
      websiteUrl: v.url(contact.websiteUrl, 'Website URL'),
      socialMediaLinks: {
        twitter: v.url(social.twitter, 'Twitter link'),
        facebook: v.url(social.facebook, 'Facebook link'),
      },
    },
    location: {
      state: v.str(location.state, 'State', { max: 80 }),
      district: v.str(location.district, 'District', { max: 80 }),
      mandal: v.str(location.mandal, 'Mandal', { max: 80 }),
      village: v.str(location.village, 'Village', { max: 80 }),
      gpsCoordinates: lat === undefined ? undefined : { lat, lng },
      googleMapsLocation: v.url(location.googleMapsLocation, 'Google Maps link'),
    },
    timings: {
      workingHours: v.str(timings.workingHours, 'Working hours', { required: false, max: 50 }) || '09:00 AM - 05:00 PM',
      lunchBreakTiming: v.str(timings.lunchBreakTiming, 'Lunch break', { required: false, max: 50 }) || '01:00 PM - 02:00 PM',
      weeklyHolidays: timings.weeklyHolidays === undefined
        ? ['Sunday', 'Second Saturday']
        : v.list(timings.weeklyHolidays, 'Weekly holidays', { maxItems: 7, maxLen: 30 }),
      publicHolidaysInfo: v.str(timings.publicHolidaysInfo, 'Public holidays info', { required: false, max: 300 }),
    },
  };
};

module.exports = { buildOfficePayload };
