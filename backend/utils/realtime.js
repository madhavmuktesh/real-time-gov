// Broadcast an officer's live status to everyone currently viewing their office.
exports.emitOfficerStatus = (io, officer) => {
  if (!io || !officer?.office) return;
  const officeId = String(officer.office._id || officer.office);
  io.to(`office:${officeId}`).emit('officer:status', {
    officerId: String(officer._id),
    officeId,
    status: officer.currentStatus,
    statusNote: officer.statusNote || '',
    statusUpdatedAt: officer.statusUpdatedAt || new Date(),
  });
};
