const pool = require("../config/db");
const bcrypt = require("bcryptjs");

const userModel = require("../models/userModel");
const generateToken = require("../utils/generateToken");

// ==========================================
// HOSPITAL REGISTRATION
// ==========================================

const registerHospital = async (data) => {
    // Hash password before starting the transaction
    const passwordHash = await bcrypt.hash(data.password, 12);

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Create hospital organization
        const organizationQuery = `
            INSERT INTO organizations (
                name,
                license_number,
                organization_type,
                email,
                phone,
                address
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING organization_id, name, status;
        `;

        const organizationResult = await client.query(
            organizationQuery,
            [
                data.organizationName,
                data.licenseNumber,
                data.organizationType,
                data.organizationEmail,
                data.phone,
                data.address
            ]
        );

        const organization = organizationResult.rows[0];

        // 2. Create hospital administrator
        const userQuery = `
            INSERT INTO users (
                organization_id,
                full_name,
                email,
                password_hash
            )
            VALUES ($1, $2, $3, $4)
            RETURNING user_id, full_name, email;
        `;

        const userResult = await client.query(
            userQuery,
            [
                organization.organization_id,
                data.fullName,
                data.userEmail,
                passwordHash
            ]
        );

        const user = userResult.rows[0];

        // 3. Find HOSPITAL_ADMIN role
        const roleResult = await client.query(
            `SELECT role_id
             FROM roles
             WHERE role_name = $1`,
            ["HOSPITAL_ADMIN"]
        );

        if (roleResult.rows.length === 0) {
            throw new Error("HOSPITAL_ADMIN role not found");
        }

        // 4. Assign role to hospital administrator
        await client.query(
            `INSERT INTO user_roles (user_id, role_id)
             VALUES ($1, $2)`,
            [user.user_id, roleResult.rows[0].role_id]
        );

        // 5. Commit transaction
        await client.query("COMMIT");

        return {
            organization,
            user
        };

    } catch (error) {

        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};


// ==========================================
// USER LOGIN
// ==========================================

const login = async (email, password) => {

    // 1. Find user in database
    const user = await userModel.findUserForLogin(email);

    if (!user) {
        throw new Error("Invalid email or password");
    }

    // 2. Check account status
    if (!user.is_active) {
        throw new Error("Your account is inactive");
    }

    // 3. Verify password
    const passwordMatch = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatch) {
        throw new Error("Invalid email or password");
    }

    // 4. Generate JWT
    const token = generateToken(user);

    // 5. Update last login
    await userModel.updateLastLogin(user.user_id);

    // 6. Return authenticated user
    return {
        user: {
            userId: user.user_id,
            organizationId: user.organization_id,
            fullName: user.full_name,
            email: user.email,
            roles: user.roles,
            organizationStatus: user.organization_status
        },
        token
    };
};


// ==========================================
// EXPORT SERVICES
// ==========================================

module.exports = {
    registerHospital,
    login
};
