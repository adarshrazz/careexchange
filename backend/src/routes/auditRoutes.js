const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  getAuditLogs,
} = require("../controllers/auditController");

// Only administrators can access audit logs
router.use(authenticateToken, authorizeRoles("ADMIN"));

router.get("/", getAuditLogs);

module.exports = router;