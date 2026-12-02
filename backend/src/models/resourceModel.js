
const pool = require("../config/db");

// Create a new medical resource
const createResource = async (resourceData, db = pool) => {
    const {
        organizationId,
        resourceName,
        category,
        description,
        unit
    } = resourceData;

    const query = `
        INSERT INTO resources (
            organization_id,
            resource_name,
            category,
            description,
            unit
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *;
    `;

    const values = [
        organizationId,
        resourceName,
        category,
        description || null,
        unit
    ];

    const result = await db.query(query, values);

    return result.rows[0];
};

// Get all resources belonging to an organization
const getResourcesByOrganization = async (organizationId) => {
    const query = `
        SELECT *
        FROM resources
        WHERE organization_id = $1
        ORDER BY created_at DESC;
    `;

    const result = await pool.query(query, [organizationId]);

    return result.rows;
};

// Get all active resources
const getActiveResources = async (organizationId) => {
    const query = `
        SELECT *
        FROM resources
        WHERE organization_id = $1
          AND is_active = TRUE
        ORDER BY resource_name ASC;
    `;

    const result = await pool.query(query, [organizationId]);

    return result.rows;
};

// Get a resource by ID
const getResourceById = async (resourceId, organizationId, db = pool) => {
    const query = `
        SELECT *
        FROM resources
        WHERE resource_id = $1
          AND organization_id = $2;
    `;

    const result = await db.query(query, [
        resourceId,
        organizationId
    ]);

    return result.rows[0] || null;
};

// Update a resource
const updateResource = async (resourceId, organizationId, resourceData, db = pool) => {
    const {
        resourceName,
        category,
        description,
        unit
    } = resourceData;

    const query = `
        UPDATE resources
        SET
            resource_name = $1,
            category = $2,
            description = $3,
            unit = $4,
            updated_at = CURRENT_TIMESTAMP
        WHERE resource_id = $5
          AND organization_id = $6
        RETURNING *;
    `;

    const values = [
        resourceName,
        category,
        description || null,
        unit,
        resourceId,
        organizationId
    ];

    const result = await db.query(query, values);

    return result.rows[0] || null;
};

// Deactivate a resource
const deactivateResource = async (resourceId, organizationId, db = pool) => {
    const query = `
        UPDATE resources
        SET
            is_active = FALSE,
            updated_at = CURRENT_TIMESTAMP
        WHERE resource_id = $1
          AND organization_id = $2
          AND is_active = TRUE
        RETURNING *;
    `;

    const result = await db.query(query, [
        resourceId,
        organizationId
    ]);

    return result.rows[0] || null;
};

module.exports = {
    createResource,
    getResourcesByOrganization,
    getActiveResources,
    getResourceById,
    updateResource,
    deactivateResource
};
