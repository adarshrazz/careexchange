
const hospitalModel = require("../models/hospitalModel");
const hospitalService = require("../services/hospitalService");

// Get all hospitals
const getAllHospitals = async (req, res) => {
    try {
        const hospitals = await hospitalModel.getAllHospitals();

        res.status(200).json({
            success: true,
            count: hospitals.length,
            data: hospitals
        });
    } catch (error) {
        console.error("Get all hospitals error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve hospitals"
        });
    }
};

// Get pending hospitals
const getPendingHospitals = async (req, res) => {
    try {
        const hospitals = await hospitalModel.getHospitalsByStatus(
            "PENDING"
        );

        res.status(200).json({
            success: true,
            count: hospitals.length,
            data: hospitals
        });
    } catch (error) {
        console.error("Get pending hospitals error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve pending hospitals"
        });
    }
};

// Get hospital by ID
const getHospitalById = async (req, res) => {
    try {
        const { organizationId } = req.params;

        if (!/^\d+$/.test(organizationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital ID"
            });
        }

        const hospital = await hospitalModel.getHospitalById(
            organizationId
        );

        if (!hospital) {
            return res.status(404).json({
                success: false,
                message: "Hospital not found"
            });
        }

        res.status(200).json({
            success: true,
            data: hospital
        });
    } catch (error) {
        console.error("Get hospital error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve hospital"
        });
    }
};

// Approve hospital
const approveHospital = async (req, res) => {
    try {
        const { organizationId } = req.params;
        const adminUserId = req.user.userId;

        if (!/^\d+$/.test(organizationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital ID"
            });
        }

        const hospital = await hospitalService.approveHospital(
            organizationId,
            adminUserId
        );

        res.status(200).json({
            success: true,
            message: "Hospital approved successfully",
            data: hospital
        });
    } catch (error) {
        console.error("Approve hospital error:", error.message);

        if (error.message === "HOSPITAL_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Hospital not found"
            });
        }

        if (error.message === "HOSPITAL_NOT_PENDING") {
            return res.status(409).json({
                success: false,
                message: "Hospital is not awaiting verification"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to approve hospital"
        });
    }
};

// Reject hospital
const rejectHospital = async (req, res) => {
    try {
        const { organizationId } = req.params;
        const adminUserId = req.user.userId;

        if (!/^\d+$/.test(organizationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital ID"
            });
        }

        const hospital = await hospitalService.rejectHospital(
            organizationId,
            adminUserId
        );

        res.status(200).json({
            success: true,
            message: "Hospital rejected successfully",
            data: hospital
        });
    } catch (error) {
        console.error("Reject hospital error:", error.message);

        if (error.message === "HOSPITAL_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Hospital not found"
            });
        }

        if (error.message === "HOSPITAL_NOT_PENDING") {
            return res.status(409).json({
                success: false,
                message: "Hospital is not awaiting verification"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to reject hospital"
        });
    }
};

module.exports = {
    getAllHospitals,
    getPendingHospitals,
    getHospitalById,
    approveHospital,
    rejectHospital
};
