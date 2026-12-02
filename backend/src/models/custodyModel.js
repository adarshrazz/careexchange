
const pool = require("../config/db");

// Record a custody event
// Accepts an optional database client for transaction support
const createCustodyEvent = async (
  allocationId,
  fromOrganizationId,
  toOrganizationId,
  recordedBy,
  eventType,
  eventNotes = null,
  db = pool
) => {
  const query = `
    INSERT INTO custody_events (
      allocation_id,
      from_organization_id,
      to_organization_id,
      recorded_by,
      event_type,
      event_notes
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *;
  `;

  const result = await db.query(query, [
    allocationId,
    fromOrganizationId,
    toOrganizationId,
    recordedBy,
    eventType,
    eventNotes,
  ]);

  return result.rows[0];
};

// Get custody history for an allocation
const getCustodyHistory = async (allocationId) => {
  const query = `
    SELECT
      ce.*,
      fo.name AS from_hospital,
      too.name AS to_hospital,
      u.full_name AS recorded_by_name
    FROM custody_events ce
    LEFT JOIN organizations fo
      ON ce.from_organization_id = fo.organization_id
    LEFT JOIN organizations too
      ON ce.to_organization_id = too.organization_id
    INNER JOIN users u
      ON ce.recorded_by = u.user_id
    WHERE ce.allocation_id = $1
    ORDER BY ce.event_timestamp ASC;
  `;

  const result = await pool.query(query, [allocationId]);

  return result.rows;
};

// Get the hospitals associated with an allocation
const getAllocationParties = async (allocationId) => {
  const query = `
    SELECT
      a.allocation_id,
      r.organization_id AS supplier_organization_id,
      rr.requesting_organization_id
    FROM allocations a
    INNER JOIN resource_requests rr
      ON a.request_id = rr.request_id
    INNER JOIN resources r
      ON rr.resource_id = r.resource_id
    WHERE a.allocation_id = $1;
  `;

  const result = await pool.query(query, [allocationId]);

  return result.rows[0] || null;
};

module.exports = {
  createCustodyEvent,
  getCustodyHistory,
  getAllocationParties,
};
