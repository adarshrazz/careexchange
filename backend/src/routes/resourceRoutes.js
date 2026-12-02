
const express = require("express");
const router = express.Router();

const resourceController = require("../controllers/resourceController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Require authentication and HOSPITAL_ADMIN role
router.use(
    authenticateToken,
    authorizeRoles("HOSPITAL_ADMIN")
);

// Create a resource
router.post("/", resourceController.createResource);

// Get all resources belonging to the hospital
router.get("/", resourceController.getResources);

// Get active resources
router.get("/active", resourceController.getActiveResources);

// Get a resource by ID
router.get("/:resourceId", resourceController.getResourceById);

// Update a resource
router.patch("/:resourceId", resourceController.updateResource);

// Deactivate a resource
router.patch(
    "/:resourceId/deactivate",
    resourceController.deactivateResource
);

module.exports = router;
