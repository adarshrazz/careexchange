
const { createAuditLog, getAuditLogs } = require("../models/auditModel");

// Record an audit log
const recordAuditLog = async (
  userId,
  action,
  entityType,
  entityId = null,
  oldValues = null,
  newValues = null,
  ipAddress = null,
  db
) => {
  return await createAuditLog(
    userId,
    action,
    entityType,
    entityId,
    oldValues,
    newValues,
    ipAddress,
    db
  );
};

// Retrieve audit logs
const fetchAuditLogs = async (limit = 100) => {
  const parsedLimit = Number(limit);

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 500) {
    const error = new Error("Limit must be between 1 and 500");
    error.statusCode = 400;
    throw error;
  }

  return await getAuditLogs(parsedLimit);
};

module.exports = {
  recordAuditLog,
  fetchAuditLogs,
};