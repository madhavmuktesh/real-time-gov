const { trusted } = require('mongoose');
const AbsenceReport = require('../models/AbsenceReport');

// A report stays visible to the public for this long, or until the officer
// changes their status (which is their answer to it), whichever comes first.
const REPORT_WINDOW_MS = 3 * 60 * 60 * 1000;

/**
 * Live, un-dismissed "not at desk" reports for officers currently shown as Available.
 * Returns { [officerId]: { count, lastAt } }.
 */
const activeReportsFor = async (officers) => {
  const working = officers.filter((o) => o.currentStatus === 'Working');
  if (!working.length) return {};

  const since = new Date(Date.now() - REPORT_WINDOW_MS);
  const reports = await AbsenceReport.find({
    officer: trusted({ $in: working.map((o) => o._id) }),
    state: trusted({ $ne: 'dismissed' }),
    createdAt: trusted({ $gte: since }),
  })
    .select('officer createdAt')
    .lean();

  const byId = Object.fromEntries(working.map((o) => [String(o._id), o]));
  const result = {};
  for (const r of reports) {
    const officer = byId[String(r.officer)];
    // A status change after the report means the officer has responded to it
    if (officer.statusUpdatedAt && r.createdAt < new Date(officer.statusUpdatedAt)) continue;
    const entry = (result[String(r.officer)] ||= { count: 0, lastAt: null });
    entry.count += 1;
    if (!entry.lastAt || r.createdAt > entry.lastAt) entry.lastAt = r.createdAt;
  }
  return result;
};

/** Tell everyone viewing the office how many open reports an officer now has. */
const emitReportUpdate = async (io, officer) => {
  if (!io || !officer?.office) return;
  const officeId = String(officer.office._id || officer.office);
  const active = (await activeReportsFor([officer]))[String(officer._id)];
  io.to(`office:${officeId}`).emit('officer:reports', {
    officerId: String(officer._id),
    officeId,
    count: active?.count || 0,
    lastAt: active?.lastAt || null,
  });
};

module.exports = { REPORT_WINDOW_MS, activeReportsFor, emitReportUpdate };
