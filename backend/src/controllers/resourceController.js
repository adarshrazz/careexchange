
const resourceService = require("../services/resourceService");

// Create resource
const createResource = async (req, res) => {
    try {
        const organizationId = req.user.organizationId;

        const resource = await resourceService.createResource(
            organizationId,
            req.body,
            req.user.userId
        );
        

        res.status(201).json({
            success: true,
            message: "Resource created successfully",
            data: resource
        });
    } catch (error) {
        console.error("Create resource error:", error.message);

        if (error.message === "ORGANIZATION_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Organization not found"
            });
        }

        if (error.message === "ORGANIZATION_NOT_VERIFIED") {
            return res.status(403).json({
                success: false,
                message: "Organization is not verified"
            });
        }

        if (error.message === "INVALID_RESOURCE_DATA") {
            return res.status(400).json({
                success: false,
                message: "Resource name, category and unit are required"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to create resource"
        });
    }
};

// Get all organization resources
const getResources = async (req, res) => {
    try {
        const organizationId = req.user.organizationId;

        const resources =
            await resourceService.getResourcesByOrganization(
                organizationId
            );

        res.status(200).json({
            success: true,
            count: resources.length,
            data: resources
        });
    } catch (error) {
        console.error("Get resources error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve resources"
        });
    }
};

// Get active resources
const getActiveResources = async (req, res) => {
    try {
        const organizationId = req.user.organizationId;

        const resources =
            await resourceService.getActiveResources(
                organizationId
            );

        res.status(200).json({
            success: true,
            count: resources.length,
            data: resources
        });
    } catch (error) {
        console.error("Get active resources error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve active resources"
        });
    }
};

// Get resource by ID
const getResourceById = async (req, res) => {
    try {
        const { resourceId } = req.params;
        const organizationId = req.user.organizationId;

        if (!/^\d+$/.test(resourceId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID"
            });
        }

        const resource = await resourceService.getResourceById(
            resourceId,
            organizationId
        );

        res.status(200).json({
            success: true,
            data: resource
        });
    } catch (error) {
        console.error("Get resource error:", error.message);

        if (error.message === "RESOURCE_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Resource not found"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to retrieve resource"
        });
    }
};

// Update resource
const updateResource = async (req, res) => {
    try {
        const { resourceId } = req.params;
        const organizationId = req.user.organizationId;

        if (!/^\d+$/.test(resourceId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID"
            });
        }

        const resource = await resourceService.updateResource(
            resourceId,
            organizationId,
            req.body,
            req.user.userId
        );

        res.status(200).json({
            success: true,
            message: "Resource updated successfully",
            data: resource
        });
    } catch (error) {
        console.error("Update resource error:", error.message);

        if (error.message === "RESOURCE_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Resource not found"
            });
        }

        if (error.message === "INVALID_RESOURCE_DATA") {
            return res.status(400).json({
                success: false,
                message: "Resource name, category and unit are required"
            });
        }

        if (error.message === "ORGANIZATION_NOT_VERIFIED") {
            return res.status(403).json({
                success: false,
                message: "Organization is not verified"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to update resource"
        });
    }
};

// Deactivate resource
const deactivateResource = async (req, res) => {
    try {
        const { resourceId } = req.params;
        const organizationId = req.user.organizationId;

        if (!/^\d+$/.test(resourceId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid resource ID"
            });
        }

        const resource = await resourceService.deactivateResource(
            resourceId,
            organizationId,
            req.user.userId
        );

        res.status(200).json({
            success: true,
            message: "Resource deactivated successfully",
            data: resource
        });
    } catch (error) {
        console.error("Deactivate resource error:", error.message);

        if (error.message === "RESOURCE_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Resource not found"
            });
        }

        if (error.message === "RESOURCE_ALREADY_INACTIVE") {
    return res.status(409).json({
        success: false,
        message: "Resource is already inactive"
    });
}   

        if (error.message === "ORGANIZATION_NOT_VERIFIED") {
            return res.status(403).json({
                success: false,
                message: "Organization is not verified"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to deactivate resource"
        });
    }
};

module.exports = {
    createResource,
    getResources,
    getActiveResources,
    getResourceById,
    updateResource,
    deactivateResource
};
