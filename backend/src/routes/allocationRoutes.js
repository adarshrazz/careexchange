
const express = require("express");
const router = express.Router();

const { authenticateToken, authorizeRoles } = require("../middleware/authMiddleware");
const { allocateResource } = require("../controllers/allocationController");

// All allocation routes require an authenticated hospital administrator
router.use(authenticateToken, authorizeRoles("HOSPITAL_ADMIN"));

// Allocate an approved resource request
router.post("/:requestId", allocateResource);

module.exports = router;
