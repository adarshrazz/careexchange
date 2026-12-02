
require("dotenv").config();

const bcrypt = require("bcryptjs");
const pool = require("../src/config/db");

const createAdmin = async () => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const adminName = "System Administrator";
        const adminEmail = "admin@careexchange.com";
        const adminPassword = "ChangeThis@123";

        // Check whether admin already exists
        const existingUser = await client.query(
            "SELECT user_id FROM users WHERE email = $1",
            [adminEmail]
        );

        if (existingUser.rowCount > 0) {
            throw new Error("ADMIN_ALREADY_EXISTS");
        }

        // Hash password
        const passwordHash = await bcrypt.hash(
            adminPassword,
            12
        );

        // Create admin user without hospital organization
        const userResult = await client.query(
            `INSERT INTO users
                (organization_id, full_name, email, password_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING user_id, full_name, email`,
            [null, adminName, adminEmail, passwordHash]
        );

        const adminUserId = userResult.rows[0].user_id;

        // Find ADMIN role
        const roleResult = await client.query(
            "SELECT role_id FROM roles WHERE role_name = $1",
            ["ADMIN"]
        );

        if (roleResult.rowCount === 0) {
            throw new Error("ADMIN_ROLE_NOT_FOUND");
        }

        // Assign ADMIN role
        await client.query(
            `INSERT INTO user_roles (user_id, role_id)
             VALUES ($1, $2)`,
            [adminUserId, roleResult.rows[0].role_id]
        );

        await client.query("COMMIT");

        console.log("Admin account created successfully.");
        console.log("Email:", adminEmail);
        console.log("Temporary password:", adminPassword);
        console.log("Change this password before deployment.");

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
};

createAdmin();
