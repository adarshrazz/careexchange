
const pool = require("../config/db");
const hospitalModel = require("../models/hospitalModel");

// Approve a hospital
const approveHospital = async (organizationId, adminUserId) => {
    const query = `
        UPDATE organizations
        SET
            status = 'VERIFIED',
            verified_by = $2,
            verified_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE organization_id = $1
          AND status = 'PENDING'
        RETURNING *;
    `;

    const result = await pool.query(query, [
        organizationId,
        adminUserId
    ]);

    if (result.rowCount === 0) {
        const hospital = await hospitalModel.getHospitalById(
            organizationId
        );

        if (!hospital) {
            throw new Error("HOSPITAL_NOT_FOUND");
        }

        throw new Error("HOSPITAL_NOT_PENDING");
    }

    return result.rows[0];
};

// Reject a hospital
const rejectHospital = async (organizationId, adminUserId) => {
    const query = `
        UPDATE organizations
        SET
            status = 'REJECTED',
            verified_by = $2,
            verified_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE organization_id = $1
          AND status = 'PENDING'
        RETURNING *;
    `;

    const result = await pool.query(query, [
        organizationId,
        adminUserId
    ]);

    if (result.rowCount === 0) {
        const hospital = await hospitalModel.getHospitalById(
            organizationId
        );

        if (!hospital) {
            throw new Error("HOSPITAL_NOT_FOUND");
        }

        throw new Error("HOSPITAL_NOT_PENDING");
    }

    return result.rows[0];
};

module.exports = {
    approveHospital,
    rejectHospital
};
