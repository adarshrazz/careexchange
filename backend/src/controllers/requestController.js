
const requestService = require("../services/requestService");

// Create a resource request
const createRequest = async (req, res) => {
  try {
    const requestData = {
      requestingOrganizationId: req.user.organizationId,
      resourceId: req.body.resourceId,
      requestedQuantity: req.body.requestedQuantity,
      requestReason: req.body.requestReason,
      requiredBy: req.body.requiredBy || null
    };

    const request = await requestService.createRequest(requestData);

    return res.status(201).json({
      success: true,
      message: "Resource request created successfully",
      data: request
    });
  } catch (error) {
    console.error("Create request error:", error);

    const statusCodes = {
      ORGANIZATION_NOT_FOUND: 404,
      RESOURCE_NOT_FOUND: 404,
      ORGANIZATION_NOT_VERIFIED: 403,
      SUPPLIER_NOT_VERIFIED: 403,
      RESOURCE_INACTIVE: 409,
      OWN_RESOURCE_REQUEST: 400,
      INVALID_REQUEST_DATA: 400
    };

    return res.status(statusCodes[error.code] || 500).json({
      success: false,
      message: error.message || "Failed to create resource request"
    });
  }
};

// Get incoming requests
const getIncomingRequests = async (req, res) => {
  try {
    const requests = await requestService.getIncomingRequests(
      req.user.organizationId
    );

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    console.error("Get incoming requests error:", error);

    const statusCode =
      error.code === "ORGANIZATION_NOT_FOUND" ? 404 :
      error.code === "ORGANIZATION_NOT_VERIFIED" ? 403 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to retrieve incoming requests"
    });
  }
};

// Get outgoing requests
const getOutgoingRequests = async (req, res) => {
  try {
    const requests = await requestService.getOutgoingRequests(
      req.user.organizationId
    );

    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    console.error("Get outgoing requests error:", error);

    const statusCode =
      error.code === "ORGANIZATION_NOT_FOUND" ? 404 :
      error.code === "ORGANIZATION_NOT_VERIFIED" ? 403 : 500;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to retrieve outgoing requests"
    });
  }
};

// Get a specific request
const getRequestById = async (req, res) => {
  try {
    const request = await requestService.getRequestById(
      req.params.requestId,
      req.user.organizationId
    );

    return res.status(200).json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error("Get request error:", error);

    const statusCodes = {
      ORGANIZATION_NOT_FOUND: 404,
      ORGANIZATION_NOT_VERIFIED: 403,
      REQUEST_NOT_FOUND: 404,
      FORBIDDEN: 403
    };

    return res.status(statusCodes[error.code] || 500).json({
      success: false,
      message: error.message || "Failed to retrieve resource request"
    });
  }
};

// Approve or reject a request
const reviewRequest = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    const updatedRequest = await requestService.reviewRequest(
      req.params.requestId,
      req.user.organizationId,
      req.user.userId,
      status,
      rejectionReason
    );

    return res.status(200).json({
      success: true,
      message: `Resource request ${status.toLowerCase()} successfully`,
      data: updatedRequest
    });
  } catch (error) {
    console.error("Review request error:", error);

    const statusCodes = {
      ORGANIZATION_NOT_FOUND: 404,
      ORGANIZATION_NOT_VERIFIED: 403,
      REQUEST_NOT_FOUND: 404,
      FORBIDDEN: 403,
      INVALID_REQUEST_STATUS: 400,
      REJECTION_REASON_REQUIRED: 400,
      REQUEST_ALREADY_REVIEWED: 409,
      REQUEST_UPDATE_CONFLICT: 409
    };

    return res.status(statusCodes[error.code] || 500).json({
      success: false,
      message: error.message || "Failed to review resource request"
    });
  }
};

module.exports = {
  createRequest,
  getIncomingRequests,
  getOutgoingRequests,
  getRequestById,
  reviewRequest
};
