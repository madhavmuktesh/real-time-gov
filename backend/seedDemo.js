// Loads demo offices, officers and accounts so every portal can be tried.
// Usage:   npm run seed:demo            (safe to re-run: resets demo data only)
//          npm run seed:demo -- --remove (deletes all demo data)
// Every demo account uses one password: DEMO_PASSWORD from .env, or Demo@2026.
// Real offices, officers and admins are never touched.
const mongoose = require('mongoose');
const { mongoUri } = require('./config/env');
const Admin = require('./models/Admin');
const Citizen = require('./models/Citizen');
const Office = require('./models/Office');
const Officer = require('./models/Officer');
const AttendanceLog = require('./models/AttendanceLog');
const AbsenceReport = require('./models/AbsenceReport');
const v = require('./utils/validate');
const { hashPassword } = require('./utils/password');

const DEMO_TAG = 'GovConnect demo data'; // stored in Office.jurisdiction to find demo offices again
const DEMO_DOMAIN = '@govconnect.test';
const PASSWORD = v.password(process.env.DEMO_PASSWORD || 'Demo@2026', 'DEMO_PASSWORD');

const OFFICES = [
  {
    key: 'tenali',
    officeName: 'Mandal Revenue Office, Tenali',
    departmentMinistry: 'Revenue Department',
    officeType: 'Revenue',
    officeDescription: 'Land records, income and caste certificates, pattadar passbooks.',
    contact: { officeAddress: 'Bose Road, Tenali', postalCode: '522201', phoneNumbers: ['0864-4222333'] },
    location: { state: 'Andhra Pradesh', district: 'Guntur', mandal: 'Tenali', village: 'Tenali', gpsCoordinates: { lat: 16.2379, lng: 80.6444 } },
  },
  {
    key: 'vijayawada',
    officeName: 'Municipal Corporation Ward Office, Governorpet',
    departmentMinistry: 'Municipal Administration',
    officeType: 'Municipal',
    officeDescription: 'Property tax, birth and death certificates, building permissions.',
    contact: { officeAddress: 'MG Road, Governorpet, Vijayawada', postalCode: '520002', phoneNumbers: ['0866-2577777'] },
    location: { state: 'Andhra Pradesh', district: 'NTR', mandal: 'Vijayawada Urban', village: 'Governorpet', gpsCoordinates: { lat: 16.5143, lng: 80.6305 } },
  },
  {
    key: 'mangalagiri',
    officeName: 'Primary Health Centre, Mangalagiri',
    departmentMinistry: 'Health, Medical & Family Welfare',
    officeType: 'Health',
    officeDescription: 'Outpatient care, vaccinations and maternal health services.',
    contact: { officeAddress: 'Main Road, Mangalagiri', postalCode: '522503', phoneNumbers: ['08645-232100'] },
    location: { state: 'Andhra Pradesh', district: 'Guntur', mandal: 'Mangalagiri', village: 'Mangalagiri', gpsCoordinates: { lat: 16.4307, lng: 80.5525 } },
  },
];

// Statuses other than Inactive get an open attendance record, like a real check-in
const OFFICERS = [
  { id: 'DEMO-001', name: 'Anitha Reddy', designation: 'Mandal Revenue Officer', department: 'Revenue', office: 'tenali', status: 'Working' },
  { id: 'DEMO-002', name: 'Ravi Kumar', designation: 'Deputy Tahsildar', department: 'Revenue', office: 'tenali', status: 'Field Duty', note: 'Land survey in Kolakaluru, back by 3 PM' },
  { id: 'DEMO-003', name: 'Salma Khan', designation: 'Senior Assistant', department: 'Certificates', office: 'tenali', status: 'Working' },
  { id: 'DEMO-004', name: 'Lakshmi Devi', designation: 'Village Revenue Officer', department: 'Revenue', office: 'tenali', status: 'Inactive' },
  { id: 'DEMO-005', name: 'Prakash Naidu', designation: 'Ward Secretary', department: 'Property Tax', office: 'vijayawada', status: 'On Break', note: 'Back in 15 minutes' },
  { id: 'DEMO-006', name: 'Meena Kumari', designation: 'Sanitary Inspector', department: 'Sanitation', office: 'vijayawada', status: 'Working' },
  { id: 'DEMO-007', name: 'Suresh Babu', designation: 'Registrar of Births & Deaths', department: 'Certificates', office: 'vijayawada', status: 'Inactive' },
  { id: 'DEMO-008', name: 'Dr. Padmaja Rao', designation: 'Medical Officer', department: 'Outpatient', office: 'mangalagiri', status: 'Working' },
  { id: 'DEMO-009', name: 'Kiran Teja', designation: 'Staff Nurse', department: 'Outpatient', office: 'mangalagiri', status: 'Working' },
];

// Grey silhouette standing in for a check-in selfie
const PLACEHOLDER_PHOTO =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e8e2d0"/><circle cx="60" cy="46" r="22" fill="#a9a28c"/><rect x="24" y="76" width="72" height="44" rx="22" fill="#a9a28c"/></svg>'
  ).toString('base64');

const removeDemo = async () => {
  const offices = await Office.find({ jurisdiction: DEMO_TAG }).select('_id');
  const officeIds = offices.map((o) => o._id);
  const officers = await Officer.find({ $or: [{ office: { $in: officeIds } }, { email: new RegExp(`${v.escapeRegex(DEMO_DOMAIN)}$`) }] }).select('_id');
  const officerIds = officers.map((o) => o._id);

  const demoCitizens = await Citizen.find({ email: new RegExp(`${v.escapeRegex(DEMO_DOMAIN)}$`) }).distinct('_id');
  const [logs, , offs, offc, adm, cit] = await Promise.all([
    AttendanceLog.deleteMany({ officerId: { $in: officerIds } }),
    AbsenceReport.deleteMany({ $or: [{ officer: { $in: officerIds } }, { office: { $in: officeIds } }, { citizen: { $in: demoCitizens } }] }),
    Officer.deleteMany({ _id: { $in: officerIds } }),
    Office.deleteMany({ _id: { $in: officeIds } }),
    Admin.deleteMany({ email: new RegExp(`${v.escapeRegex(DEMO_DOMAIN)}$`) }),
    Citizen.deleteMany({ email: new RegExp(`${v.escapeRegex(DEMO_DOMAIN)}$`) }),
  ]);
  console.log(`🧹 Removed ${offc.deletedCount} offices, ${offs.deletedCount} officers, ${logs.deletedCount} attendance logs, ${adm.deletedCount} admins, ${cit.deletedCount} citizens.`);
};

const seedDemo = async () => {
  const hash = await hashPassword(PASSWORD);
  const now = new Date();

  const officeIds = {};
  for (const { key, ...data } of OFFICES) {
    const office = await Office.findOneAndUpdate(
      { officeName: data.officeName, jurisdiction: DEMO_TAG },
      { ...data, jurisdiction: DEMO_TAG },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    officeIds[key] = office._id;
  }

  const upsertAccount = (Model, email, fields) =>
    Model.findOneAndUpdate({ email }, { ...fields, email, password: hash }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });

  await upsertAccount(Admin, `admin${DEMO_DOMAIN}`, { name: 'Demo Super Admin', role: 'super_admin' });
  await upsertAccount(Admin, `tenali.admin${DEMO_DOMAIN}`, { name: 'Demo Office Admin (Tenali)', role: 'office_admin', officeId: officeIds.tenali });
  await upsertAccount(Citizen, `citizen${DEMO_DOMAIN}`, { name: 'Demo Citizen', favoriteOffices: [officeIds.tenali] });

  for (const o of OFFICERS) {
    const officer = await Officer.findOneAndUpdate(
      { employeeId: o.id },
      {
        employeeId: o.id,
        name: o.name,
        email: `${o.id.toLowerCase()}${DEMO_DOMAIN}`,
        password: hash,
        designation: o.designation,
        department: o.department,
        office: officeIds[o.office],
        currentStatus: o.status,
        statusNote: o.note || '',
        statusUpdatedAt: now,
        $unset: { inviteToken: 1, inviteTokenExpire: 1 },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    // Fresh attendance: today's open shift for on-duty officers, plus a few past days
    await AttendanceLog.deleteMany({ officerId: officer._id });
    const gps = OFFICES.find((x) => x.key === o.office).location.gpsCoordinates;
    const logs = [];
    for (let daysAgo = 3; daysAgo >= 1; daysAgo--) {
      const checkIn = new Date(now);
      checkIn.setDate(checkIn.getDate() - daysAgo);
      checkIn.setHours(9, 30 + daysAgo * 5, 0, 0);
      const checkOut = new Date(checkIn);
      checkOut.setHours(17, 30, 0, 0);
      logs.push({ checkInTime: checkIn, expectedCheckOut: checkOut, actualCheckOut: checkOut });
    }
    if (o.status !== 'Inactive') {
      // Shift ends 6 hours from now so the auto-checkout job leaves it open during a demo
      logs.push({ checkInTime: new Date(now.getTime() - 2 * 3600e3), expectedCheckOut: new Date(now.getTime() + 6 * 3600e3) });
    }
    await AttendanceLog.insertMany(
      logs.map((l) => ({
        ...l,
        officerId: officer._id,
        office: officeIds[o.office],
        date: l.checkInTime,
        checkInPhotoUrl: PLACEHOLDER_PHOTO,
        checkInLocation: { lat: gps.lat, lng: gps.lng, accuracy: 12, distanceMeters: 8 },
        comments: 'Demo record',
      }))
    );
  }

  console.log('🎉 Demo data ready.');
  console.log('----------------------------------------------------');
  console.log(`Super admin:   admin${DEMO_DOMAIN}           → /admin/login`);
  console.log(`Office admin:  tenali.admin${DEMO_DOMAIN}    → /admin/login`);
  console.log(`Citizen:       citizen${DEMO_DOMAIN}         → /citizen/login`);
  console.log(`Officers:      DEMO-001 … DEMO-009 (Employee ID) → /officer/login`);
  console.log(`Password (all): ${process.env.DEMO_PASSWORD ? 'DEMO_PASSWORD from .env' : 'Demo@2026'}`);
  console.log('----------------------------------------------------');
};

const run = async () => {
  try {
    await mongoose.connect(mongoUri);
    if (process.argv.includes('--remove')) await removeDemo();
    else await seedDemo();
  } catch (error) {
    console.error('❌ Demo seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
