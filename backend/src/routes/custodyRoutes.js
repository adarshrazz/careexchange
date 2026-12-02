const express = require("express");
const router = express.Router();

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const {
  createCustodyEvent,
  getCustodyHistory,
} = require("../controllers/custodyController");

router.use(
  authenticateToken,
  authorizeRoles("HOSPITAL_ADMIN")
);

// Record a custody event
router.post("/:allocationId/events", createCustodyEvent);

// Retrieve custody history
router.get("/:allocationId/history", getCustodyHistory);

module.exports = router;