const { fetchAuditLogs } = require("../services/auditService");

// Get audit logs
const getAuditLogs = async (req, res) => {
  try {
    const limit = req.query.limit || 100;

    const logs = await fetchAuditLogs(limit);

    return res.status(200).json({
      success: true,
      message: "Audit logs retrieved successfully",
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    console.error("Audit logs error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to retrieve audit logs",
    });
  }
};

module.exports = {
  getAuditLogs,
};