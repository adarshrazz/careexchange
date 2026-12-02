const {
  recordCustodyEvent,
  getAllocationCustodyHistory,
} = require("../services/custodyService");

// Record a custody event
const createCustodyEvent = async (req, res) => {
  try {
    const { allocationId } = req.params;

    const {
      eventType,
      fromOrganizationId,
      toOrganizationId,
      eventNotes,
    } = req.body || {};

    const event = await recordCustodyEvent(
      allocationId,
      req.user.userId,
      req.user.organizationId,
      eventType,
      fromOrganizationId,
      toOrganizationId,
      eventNotes || null
    );

    return res.status(201).json({
      success: true,
      message: "Custody event recorded successfully",
      data: event,
    });
  } catch (error) {
    console.error("Custody event error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to record custody event",
    });
  }
};

// Get custody history
const getCustodyHistory = async (req, res) => {
  try {
    const { allocationId } = req.params;

    const history = await getAllocationCustodyHistory(
      allocationId,
      req.user.organizationId
    );

    return res.status(200).json({
      success: true,
      message: "Custody history retrieved successfully",
      data: history,
    });
  } catch (error) {
    console.error("Custody history error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to retrieve custody history",
    });
  }
};

module.exports = {
  createCustodyEvent,
  getCustodyHistory,
};