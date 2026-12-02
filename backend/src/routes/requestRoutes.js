
const express = require("express");
const router = express.Router();

const requestController = require("../controllers/requestController");

const {
  authenticateToken,
  authorizeRoles
} = require("../middleware/authMiddleware");

// All request routes require hospital admin authentication
router.use(
  authenticateToken,
  authorizeRoles("HOSPITAL_ADMIN")
);

// Create a resource request
router.post("/", requestController.createRequest);

// Get incoming requests
router.get("/incoming", requestController.getIncomingRequests);

// Get outgoing requests
router.get("/outgoing", requestController.getOutgoingRequests);

// Get a specific request
router.get("/:requestId", requestController.getRequestById);

// Approve or reject a request
router.patch("/:requestId/review", requestController.reviewRequest);

module.exports = router;
