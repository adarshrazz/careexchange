
const authService = require("../services/authService");
const userModel = require("../models/userModel");

// ==========================================
// HOSPITAL REGISTRATION
// ==========================================

const registerHospital = async (req, res) => {
    try {
        const {
            organizationName,
            licenseNumber,
            organizationType,
            organizationEmail,
            phone,
            address,
            fullName,
            userEmail,
            password
        } = req.body;

        const requiredFields = [
            organizationName,
            licenseNumber,
            organizationType,
            organizationEmail,
            phone,
            address,
            fullName,
            userEmail,
            password
        ];

        if (requiredFields.some(
            value => typeof value !== "string" || !value.trim()
        )) {
            return res.status(400).json({
                success: false,
                message: "All registration fields are required"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            !emailRegex.test(userEmail) ||
            !emailRegex.test(organizationEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter valid email addresses"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        const result = await authService.registerHospital({
            organizationName: organizationName.trim(),
            licenseNumber: licenseNumber.trim(),
            organizationType: organizationType.trim(),
            organizationEmail: organizationEmail.trim().toLowerCase(),
            phone: phone.trim(),
            address: address.trim(),
            fullName: fullName.trim(),
            userEmail: userEmail.trim().toLowerCase(),
            password
        });

        return res.status(201).json({
            success: true,
            message: "Hospital registration submitted for verification",
            data: result
        });

    } catch (error) {
        console.error("Hospital registration error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Hospital license, hospital email or user email already exists"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Hospital registration failed"
        });
    }
};


// ==========================================
// USER LOGIN
// ==========================================

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const result = await authService.login(
            email.trim().toLowerCase(),
            password
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        });

    } catch (error) {
        console.error("Login error:", error.message);

        if (error.message === "Invalid email or password") {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        if (error.message === "Your account is inactive") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
};


// ==========================================
// GET LOGGED-IN USER PROFILE
// ==========================================

const getMe = async (req, res) => {
    try {
        const user = await userModel.findPublicUserById(
            req.user.userId
        );

        if (!user || !user.is_active) {
            return res.status(404).json({
                success: false,
                message: "User not found or inactive"
            });
        }

        return res.status(200).json({
            success: true,
            data: user
        });

    } catch (error) {
        console.error("Profile error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve profile"
        });
    }
};


module.exports = {
    registerHospital,
    login,
    getMe
};
