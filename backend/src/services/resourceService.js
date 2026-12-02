
const pool = require("../config/db");
const resourceModel = require("../models/resourceModel");
const { recordAuditLog } = require("./auditService");

// Check whether the organization is verified
const ensureVerifiedOrganization = async (organizationId) => {
    const result = await pool.query(
        `SELECT status
         FROM organizations
         WHERE organization_id = $1`,
        [organizationId]
    );

    if (result.rowCount === 0) {
        throw new Error("ORGANIZATION_NOT_FOUND");
    }

    if (result.rows[0].status !== "VERIFIED") {
        throw new Error("ORGANIZATION_NOT_VERIFIED");
    }
};

// Validate resource input
const validateResourceData = (data) => {
    const { resourceName, category, unit } = data;

    if (
        !resourceName ||
        !category ||
        !unit ||
        typeof resourceName !== "string" ||
        typeof category !== "string" ||
        typeof unit !== "string"
    ) {
        throw new Error("INVALID_RESOURCE_DATA");
    }

    if (
        !resourceName.trim() ||
        !category.trim() ||
        !unit.trim()
    ) {
        throw new Error("INVALID_RESOURCE_DATA");
    }
};

// Create resource
const createResource = async (organizationId, data, userId) => {
    await ensureVerifiedOrganization(organizationId);
    validateResourceData(data);

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const resource = await resourceModel.createResource({
            organizationId,
            resourceName: data.resourceName.trim(),
            category: data.category.trim(),
            description: data.description?.trim() || null,
            unit: data.unit.trim()
        }, client);

        await recordAuditLog(
            userId,
            "RESOURCE_CREATED",
            "RESOURCE",
            resource.resource_id,
            null,
            resource,
            null,
            client
        );

        await client.query("COMMIT");
        return resource;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

// Get organization resources
const getResourcesByOrganization = async (organizationId) => {
    await ensureVerifiedOrganization(organizationId);

    return await resourceModel.getResourcesByOrganization(
        organizationId
    );
};

// Get active resources
const getActiveResources = async (organizationId) => {
    await ensureVerifiedOrganization(organizationId);

    return await resourceModel.getActiveResources(
        organizationId
    );
};

// Get resource by ID
const getResourceById = async (resourceId, organizationId) => {
    await ensureVerifiedOrganization(organizationId);

    const resource = await resourceModel.getResourceById(
        resourceId,
        organizationId
    );

    if (!resource) {
        throw new Error("RESOURCE_NOT_FOUND");
    }

    return resource;
};

// Update resource
const updateResource = async (
    resourceId,
    organizationId,
    data,
    userId
) => {
    await ensureVerifiedOrganization(organizationId);
    validateResourceData(data);

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const oldResource = await resourceModel.getResourceById(
            resourceId,
            organizationId,
            client
        );

        if (!oldResource) {
            throw new Error("RESOURCE_NOT_FOUND");
        }

        const resource = await resourceModel.updateResource(
            resourceId,
            organizationId,
            {
                resourceName: data.resourceName.trim(),
                category: data.category.trim(),
                description: data.description?.trim() || null,
                unit: data.unit.trim()
            },
            client
        );

        await recordAuditLog(
            userId,
            "RESOURCE_UPDATED",
            "RESOURCE",
            resource.resource_id,
            oldResource,
            resource,
            null,
            client
        );

        await client.query("COMMIT");
        return resource;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

// Deactivate resource
const deactivateResource = async (
    resourceId,
    organizationId,
    userId
) => {
    await ensureVerifiedOrganization(organizationId);

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const oldResource = await resourceModel.getResourceById(
            resourceId,
            organizationId,
            client
        );

        if (!oldResource) {
            throw new Error("RESOURCE_NOT_FOUND");
        }

        if (!oldResource.is_active) {
            throw new Error("RESOURCE_ALREADY_INACTIVE");
        }

        const resource = await resourceModel.deactivateResource(
            resourceId,
            organizationId,
            client
        );

        await recordAuditLog(
            userId,
            "RESOURCE_DEACTIVATED",
            "RESOURCE",
            resource.resource_id,
            oldResource,
            resource,
            null,
            client
        );

        await client.query("COMMIT");
        return resource;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    createResource,
    getResourcesByOrganization,
    getActiveResources,
    getResourceById,
    updateResource,
    deactivateResource
};
