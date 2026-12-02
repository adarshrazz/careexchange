
const { allocateRequest } = require("../services/allocationService");

const allocateResource = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { notes } = req.body;

    const result = await allocateRequest(
      requestId,
      req.user.userId,
      req.user.organizationId,
      notes || null
    );

    return res.status(201).json({
      success: true,
      message: "Resource allocated successfully",
      data: result,
    });
  } catch (error) {
    console.error("Allocation error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to allocate resource",
    });
  }
};

module.exports = {
  allocateResource,
};
