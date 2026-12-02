
const pool = require("../config/db");
const hospitalModel = require("../models/hospitalModel");
const { recordAuditLog } = require("./auditService");

// Approve a hospital
const approveHospital = async (organizationId, adminUserId) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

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

        const result = await client.query(query, [
            organizationId,
            adminUserId
        ]);

        if (result.rowCount === 0) {
            const hospital = await hospitalModel.getHospitalById(
                organizationId
            );

            if (!hospital) {
                const error = new Error("HOSPITAL_NOT_FOUND");
                error.code = "HOSPITAL_NOT_FOUND";
                throw error;
            }

            const error = new Error("HOSPITAL_NOT_PENDING");
            error.code = "HOSPITAL_NOT_PENDING";
            throw error;
        }

        const updatedHospital = result.rows[0];

        await recordAuditLog(
            adminUserId,
            "HOSPITAL_APPROVED",
            "ORGANIZATION",
            updatedHospital.organization_id,
            { status: "PENDING" },
            { status: "VERIFIED" },
            null,
            client
        );

        await client.query("COMMIT");

        return updatedHospital;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

// Reject a hospital
const rejectHospital = async (organizationId, adminUserId) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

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

        const result = await client.query(query, [
            organizationId,
            adminUserId
        ]);

        if (result.rowCount === 0) {
            const hospital = await hospitalModel.getHospitalById(
                organizationId
            );

            if (!hospital) {
                const error = new Error("HOSPITAL_NOT_FOUND");
                error.code = "HOSPITAL_NOT_FOUND";
                throw error;
            }

            const error = new Error("HOSPITAL_NOT_PENDING");
            error.code = "HOSPITAL_NOT_PENDING";
            throw error;
        }

        const updatedHospital = result.rows[0];

        await recordAuditLog(
            adminUserId,
            "HOSPITAL_REJECTED",
            "ORGANIZATION",
            updatedHospital.organization_id,
            { status: "PENDING" },
            { status: "REJECTED" },
            null,
            client
        );

        await client.query("COMMIT");

        return updatedHospital;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    approveHospital,
    rejectHospital
};