
const pool = require("../config/db");

// Create a new resource request
const createRequest = async (requestData) => {
  const {
    requestingOrganizationId,
    resourceId,
    requestedQuantity,
    requestReason,
    requiredBy
  } = requestData;

  const query = `
    INSERT INTO resource_requests (
      requesting_organization_id,
      resource_id,
      requested_quantity,
      request_reason,
      required_by
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;

  const values = [
    requestingOrganizationId,
    resourceId,
    requestedQuantity,
    requestReason,
    requiredBy
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
};

// Get incoming requests for a hospital
const getIncomingRequests = async (organizationId) => {
  const query = `
    SELECT
      rr.*,
      r.resource_name,
      r.category,
      r.unit,
      o.name AS requesting_hospital
    FROM resource_requests rr
    JOIN resources r
      ON rr.resource_id = r.resource_id
    JOIN organizations o
      ON rr.requesting_organization_id = o.organization_id
    WHERE r.organization_id = $1
    ORDER BY rr.created_at DESC;
  `;

  const result = await pool.query(query, [organizationId]);
  return result.rows;
};

// Get outgoing requests made by a hospital
const getOutgoingRequests = async (organizationId) => {
  const query = `
    SELECT
      rr.*,
      r.resource_name,
      r.category,
      r.unit,
      o.name AS supplying_hospital
    FROM resource_requests rr
    JOIN resources r
      ON rr.resource_id = r.resource_id
    JOIN organizations o
      ON r.organization_id = o.organization_id
    WHERE rr.requesting_organization_id = $1
    ORDER BY rr.created_at DESC;
  `;

  const result = await pool.query(query, [organizationId]);
  return result.rows;
};

// Get a specific request by ID
const getRequestById = async (requestId) => {
  const query = `
    SELECT
      rr.*,
      r.resource_name,
      r.category,
      r.unit,
      r.organization_id AS supplying_organization_id,
      requester.name AS requesting_hospital,
      supplier.name AS supplying_hospital
    FROM resource_requests rr
    JOIN resources r
      ON rr.resource_id = r.resource_id
    JOIN organizations requester
      ON rr.requesting_organization_id = requester.organization_id
    JOIN organizations supplier
      ON r.organization_id = supplier.organization_id
    WHERE rr.request_id = $1;
  `;

  const result = await pool.query(query, [requestId]);
  return result.rows[0] || null;
};

// Approve or reject a pending request
const updateRequestStatus = async (
  requestId,
  organizationId,
  reviewedBy,
  status,
  rejectionReason = null
) => {
  const query = `
    UPDATE resource_requests rr
    SET
      status = $1,
      reviewed_by = $2,
      reviewed_at = CURRENT_TIMESTAMP,
      rejection_reason = $3,
      updated_at = CURRENT_TIMESTAMP
    FROM resources r
    WHERE rr.request_id = $4
      AND rr.resource_id = r.resource_id
      AND r.organization_id = $5
      AND rr.status = 'PENDING'
    RETURNING rr.*;
  `;

  const values = [
    status,
    reviewedBy,
    rejectionReason,
    requestId,
    organizationId
  ];

  const result = await pool.query(query, values);
  return result.rows[0] || null;
};

module.exports = {
  createRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getRequestById,
  updateRequestStatus
};
