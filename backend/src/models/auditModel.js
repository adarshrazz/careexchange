const pool = require("../config/db");

// Create an audit log entry
const createAuditLog = async (
  userId,
  action,
  entityType,
  entityId = null,
  oldValues = null,
  newValues = null,
  ipAddress = null,
  db = pool
) => {
  const query = `
    INSERT INTO audit_logs (
      user_id,
      action,
      entity_type,
      entity_id,
      old_values,
      new_values,
      ip_address
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *;
  `;

  const result = await db.query(query, [
    userId,
    action,
    entityType,
    entityId,
    oldValues ? JSON.stringify(oldValues) : null,
    newValues ? JSON.stringify(newValues) : null,
    ipAddress,
  ]);

  return result.rows[0];
};


// Get audit history
const getAuditLogs = async (limit = 100) => {
  const query = `
    SELECT
      a.*,
      u.full_name AS user_name
    FROM audit_logs a
    LEFT JOIN users u
      ON a.user_id = u.user_id
    ORDER BY a.created_at DESC
    LIMIT $1;
  `;

  const result = await pool.query(query, [limit]);

  return result.rows;
};

module.exports = {
  createAuditLog,
  getAuditLogs,
};