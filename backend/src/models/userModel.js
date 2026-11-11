
const pool = require("../config/db");

// Find user by email for login
const findUserForLogin = async (email) => {
    const query = `
        SELECT
            u.user_id,
            u.organization_id,
            u.full_name,
            u.email,
            u.password_hash,
            u.is_active,
            o.status AS organization_status,
            COALESCE(
                ARRAY_AGG(DISTINCT r.role_name)
                FILTER (WHERE r.role_name IS NOT NULL),
                ARRAY[]::VARCHAR[]
            ) AS roles
        FROM users u
        LEFT JOIN organizations o
            ON u.organization_id = o.organization_id
        LEFT JOIN user_roles ur
            ON u.user_id = ur.user_id
        LEFT JOIN roles r
            ON ur.role_id = r.role_id
        WHERE LOWER(u.email) = LOWER($1)
        GROUP BY u.user_id, o.status;
    `;

    const result = await pool.query(query, [email]);

    return result.rows[0] || null;
};

// Find user by ID
const findPublicUserById = async (userId) => {
    const query = `
        SELECT
            u.user_id,
            u.organization_id,
            u.full_name,
            u.email,
            u.is_active,
            o.status AS organization_status,
            COALESCE(
                ARRAY_AGG(DISTINCT r.role_name)
                FILTER (WHERE r.role_name IS NOT NULL),
                ARRAY[]::VARCHAR[]
            ) AS roles
        FROM users u
        LEFT JOIN organizations o
            ON u.organization_id = o.organization_id
        LEFT JOIN user_roles ur
            ON u.user_id = ur.user_id
        LEFT JOIN roles r
            ON ur.role_id = r.role_id
        WHERE u.user_id = $1
        GROUP BY u.user_id, o.status;
    `;

    const result = await pool.query(query, [userId]);

    return result.rows[0] || null;
};

// Update last login time
const updateLastLogin = async (userId) => {
    await pool.query(
        `UPDATE users
         SET last_login = CURRENT_TIMESTAMP
         WHERE user_id = $1`,
        [userId]
    );
};

module.exports = {
    findUserForLogin,
    findPublicUserById,
    updateLastLogin
};
