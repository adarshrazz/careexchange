
const pool = require("../config/db");

// Get all hospitals
const getAllHospitals = async () => {
    const query = `
        SELECT
            organization_id,
            name,
            license_number,
            organization_type,
            email,
            phone,
            address,
            status,
            verified_by,
            verified_at,
            created_at
        FROM organizations
        ORDER BY created_at DESC;
    `;

    const result = await pool.query(query);
    return result.rows;
};

// Get hospitals by verification status
const getHospitalsByStatus = async (status) => {
    const query = `
        SELECT
            organization_id,
            name,
            license_number,
            organization_type,
            email,
            phone,
            address,
            status,
            created_at
        FROM organizations
        WHERE status = $1
        ORDER BY created_at DESC;
    `;

    const result = await pool.query(query, [status]);
    return result.rows;
};

// Get one hospital by ID
const getHospitalById = async (organizationId) => {
    const query = `
        SELECT
            organization_id,
            name,
            license_number,
            organization_type,
            email,
            phone,
            address,
            status,
            verified_by,
            verified_at,
            created_at
        FROM organizations
        WHERE organization_id = $1;
    `;

    const result = await pool.query(query, [organizationId]);
    return result.rows[0] || null;
};


// Get the current verification status of a hospital
const getHospitalStatus = async (organizationId) => {
    const query = `
        SELECT status
        FROM organizations
        WHERE organization_id = $1;
    `;

    const result = await pool.query(query, [organizationId]);

    return result.rows[0] || null;
};


module.exports = {
    getAllHospitals,
    getHospitalsByStatus,
    getHospitalById,
    getHospitalStatus
};
