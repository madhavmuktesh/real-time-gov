const cron = require('node-cron');
const { trusted } = require('mongoose');
const AttendanceLog = require('../models/AttendanceLog');
const Officer = require('../models/Officer');
const { emitOfficerStatus } = require('./realtime');

// Officers who forget to check out are closed automatically once their
// declared shift end has passed, so the public roster never shows stale
// "Working" statuses.
const autoCheckout = async (io) => {
  const overdue = await AttendanceLog.find({
    actualCheckOut: trusted({ $exists: false }),
    expectedCheckOut: trusted({ $lt: new Date() }),
  }).select('_id officerId expectedCheckOut comments');

  for (const log of overdue) {
    log.actualCheckOut = log.expectedCheckOut;
    log.autoCheckedOut = true;
    log.comments = `${log.comments} | System: auto checked-out at shift end.`.slice(0, 5000);
    await log.save();

    const officer = await Officer.findByIdAndUpdate(
      log.officerId,
      { currentStatus: 'Inactive', statusNote: '', statusUpdatedAt: new Date() },
      { returnDocument: 'after' }
    );
    if (officer) emitOfficerStatus(io, officer);
  }

  if (overdue.length) console.log(`⏱️  Auto checked-out ${overdue.length} officer(s).`);
};

exports.startCronJobs = (io) => {
  const run = () => autoCheckout(io).catch((err) => console.error('Auto-checkout job failed:', err));
  cron.schedule('*/5 * * * *', run);
  run(); // Catch up on anything missed while the server was down
};

exports.autoCheckout = autoCheckout;
