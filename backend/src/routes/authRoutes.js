const express = require("express");
const router = express.Router();

const {
    registerHospital,
    login,
    getMe
} = require("../controllers/authController");

const {
    authenticateToken
} = require("../middleware/authMiddleware");

// Hospital registration
router.post("/register-hospital", registerHospital);

// User login
router.post("/login", login);

// Get logged-in user's profile
router.get("/me", authenticateToken, getMe);

module.exports = router;