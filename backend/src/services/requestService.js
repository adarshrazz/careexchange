
const pool = require("../config/db");
const requestModel = require("../models/requestModel");

// Ensure that the organization exists and is verified
const ensureVerifiedOrganization = async (organizationId) => {
  const result = await pool.query(
    `SELECT organization_id, status
     FROM organizations
     WHERE organization_id = $1`,
    [organizationId]
  );

  if (result.rows.length === 0) {
    const error = new Error("Organization not found");
    error.code = "ORGANIZATION_NOT_FOUND";
    throw error;
  }

  if (result.rows[0].status !== "VERIFIED") {
    const error = new Error("Your organization is not verified");
    error.code = "ORGANIZATION_NOT_VERIFIED";
    throw error;
  }
};

// Create a resource request
const createRequest = async (requestData) => {
  const {
    requestingOrganizationId,
    resourceId,
    requestedQuantity,
    requestReason,
    requiredBy
  } = requestData;

  await ensureVerifiedOrganization(requestingOrganizationId);

  if (
    !Number.isInteger(Number(resourceId)) ||
    Number(resourceId) <= 0 ||
    !Number.isInteger(Number(requestedQuantity)) ||
    Number(requestedQuantity) <= 0
  ) {
    const error = new Error("Valid resource ID and positive requested quantity are required");
    error.code = "INVALID_REQUEST_DATA";
    throw error;
  }

  // Check resource availability and ownership
  const resourceResult = await pool.query(
    `SELECT
       r.resource_id,
       r.organization_id,
       r.is_active,
       o.status AS organization_status
     FROM resources r
     JOIN organizations o
       ON r.organization_id = o.organization_id
     WHERE r.resource_id = $1`,
    [resourceId]
  );

  if (resourceResult.rows.length === 0) {
    const error = new Error("Resource not found");
    error.code = "RESOURCE_NOT_FOUND";
    throw error;
  }

  const resource = resourceResult.rows[0];

  if (resource.is_active !== true) {
    const error = new Error("This resource is not active");
    error.code = "RESOURCE_INACTIVE";
    throw error;
  }

  if (resource.organization_status !== "VERIFIED") {
    const error = new Error("Supplying hospital is not verified");
    error.code = "SUPPLIER_NOT_VERIFIED";
    throw error;
  }

  if (
    String(resource.organization_id) ===
    String(requestingOrganizationId)
  ) {
    const error = new Error("You cannot request your own resource");
    error.code = "OWN_RESOURCE_REQUEST";
    throw error;
  }

  return requestModel.createRequest({
    requestingOrganizationId,
    resourceId,
    requestedQuantity: Number(requestedQuantity),
    requestReason,
    requiredBy
  });
};

// Get incoming requests
const getIncomingRequests = async (organizationId) => {
  await ensureVerifiedOrganization(organizationId);

  return requestModel.getIncomingRequests(organizationId);
};

// Get outgoing requests
const getOutgoingRequests = async (organizationId) => {
  await ensureVerifiedOrganization(organizationId);

  return requestModel.getOutgoingRequests(organizationId);
};

// Get a request accessible to the current hospital
const getRequestById = async (requestId, organizationId) => {
  await ensureVerifiedOrganization(organizationId);

  const request = await requestModel.getRequestById(requestId);

  if (!request) {
    const error = new Error("Resource request not found");
    error.code = "REQUEST_NOT_FOUND";
    throw error;
  }

  const isRequester =
    String(request.requesting_organization_id) ===
    String(organizationId);

  const isSupplier =
    String(request.supplying_organization_id) ===
    String(organizationId);

  if (!isRequester && !isSupplier) {
    const error = new Error("You are not authorized to view this request");
    error.code = "FORBIDDEN";
    throw error;
  }

  return request;
};

// Approve or reject a pending request
const reviewRequest = async (
  requestId,
  organizationId,
  reviewedBy,
  status,
  rejectionReason
) => {
  await ensureVerifiedOrganization(organizationId);

  if (!["APPROVED", "REJECTED"].includes(status)) {
    const error = new Error("Invalid request status");
    error.code = "INVALID_REQUEST_STATUS";
    throw error;
  }

  if (
    status === "REJECTED" &&
    (!rejectionReason || !rejectionReason.trim())
  ) {
    const error = new Error("Rejection reason is required");
    error.code = "REJECTION_REASON_REQUIRED";
    throw error;
  }

  const request = await requestModel.getRequestById(requestId);

  if (!request) {
    const error = new Error("Resource request not found");
    error.code = "REQUEST_NOT_FOUND";
    throw error;
  }

  if (
    String(request.supplying_organization_id) !==
    String(organizationId)
  ) {
    const error = new Error("Only the supplying hospital can review this request");
    error.code = "FORBIDDEN";
    throw error;
  }

  if (request.status !== "PENDING") {
    const error = new Error("Only pending requests can be reviewed");
    error.code = "REQUEST_ALREADY_REVIEWED";
    throw error;
  }

  const updatedRequest = await requestModel.updateRequestStatus(
    requestId,
    organizationId,
    reviewedBy,
    status,
    status === "REJECTED" ? rejectionReason.trim() : null
  );

  if (!updatedRequest) {
    const error = new Error("Request was already reviewed or could not be updated");
    error.code = "REQUEST_UPDATE_CONFLICT";
    throw error;
  }

  return updatedRequest;
};

module.exports = {
  createRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getRequestById,
  reviewRequest
};
