
const express = require("express");
const router = express.Router();

const hospitalController = require("../controllers/hospitalController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All hospital management routes require ADMIN role
router.use(authenticateToken, authorizeRoles("ADMIN"));

// Get all hospitals
router.get("/", hospitalController.getAllHospitals);

// Get pending hospitals
router.get("/pending", hospitalController.getPendingHospitals);

// Get hospital by ID
router.get("/:organizationId", hospitalController.getHospitalById);

// Approve hospital
router.patch(
    "/:organizationId/approve",
    hospitalController.approveHospital
);

// Reject hospital
router.patch(
    "/:organizationId/reject",
    hospitalController.rejectHospital
);

module.exports = router;
