
const pool = require("../config/db");

const {
  getEligibleBatchesForUpdate,
  decreaseBatchQuantity,
} = require("../models/batchModel");

const {
  getRequestForAllocation,
  getAllocationByRequestId,
  createAllocation,
  createAllocationItems,
} = require("../models/allocationModel");

const { getHospitalStatus } = require("../models/hospitalModel");
const { recordAuditLog } = require("./auditService");

const allocateRequest = async (
  requestId,
  allocatedBy,
  supplierOrganizationId,
  notes = null
) => {
  if (!Number.isInteger(Number(requestId)) || Number(requestId) <= 0) {
    const error = new Error("Invalid request ID");
    error.statusCode = 400;
    throw error;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Verify the supplier hospital's current status
    const hospital = await getHospitalStatus(
      supplierOrganizationId
    );

    if (!hospital || hospital.status !== "VERIFIED") {
      const error = new Error(
        "Only verified hospitals can allocate resources"
      );
      error.statusCode = 403;
      throw error;
    }

    // 1. Lock and retrieve the request
    const request = await getRequestForAllocation(
      client,
      requestId
    );

    if (!request) {
      const error = new Error("Request not found");
      error.statusCode = 404;
      throw error;
    }

    // 2. Prevent duplicate allocation
    const existingAllocation = await getAllocationByRequestId(
      client,
      requestId
    );

    if (existingAllocation) {
      const error = new Error(
        "This request has already been allocated"
      );
      error.statusCode = 409;
      throw error;
    }

    // 3. Only approved requests can be allocated
    if (request.status !== "APPROVED") {
      const error = new Error(
        "Only approved requests can be allocated"
      );
      error.statusCode = 409;
      throw error;
    }

    // 4. Verify that the current hospital owns the resource
    if (
      String(request.supplier_organization_id) !==
      String(supplierOrganizationId)
    ) {
      const error = new Error(
        "You are not authorized to allocate this resource"
      );
      error.statusCode = 403;
      throw error;
    }

    if (!request.resource_is_active) {
      const error = new Error("This resource is inactive");
      error.statusCode = 409;
      throw error;
    }

    // 5. Find and lock eligible batches in FEFO order
    const batches = await getEligibleBatchesForUpdate(
      client,
      request.resource_id,
      supplierOrganizationId,
      request.required_by
    );

    // 6. Check total eligible stock
    const totalAvailable = batches.reduce(
      (total, batch) =>
        total + Number(batch.quantity_available),
      0
    );

    const requestedQuantity = Number(
      request.requested_quantity
    );

    if (totalAvailable < requestedQuantity) {
      const error = new Error(
        `Insufficient eligible stock. Requested: ${requestedQuantity}, Available: ${totalAvailable}`
      );
      error.statusCode = 409;
      throw error;
    }

    // 7. Prepare FEFO allocation plan
    let remainingQuantity = requestedQuantity;
    const allocationItems = [];

    for (const batch of batches) {
      if (remainingQuantity === 0) break;

      const availableQuantity = Number(
        batch.quantity_available
      );

      const allocatedQuantity = Math.min(
        availableQuantity,
        remainingQuantity
      );

      allocationItems.push({
        batchId: batch.batch_id,
        allocatedQuantity,
      });

      remainingQuantity -= allocatedQuantity;
    }

    // 8. Decrease stock inside the same transaction
    for (const item of allocationItems) {
      await decreaseBatchQuantity(
        client,
        item.batchId,
        item.allocatedQuantity
      );
    }

    // 9. Create the main allocation record
    const allocation = await createAllocation(
      client,
      requestId,
      allocatedBy,
      notes
    );

    // 10. Save the individual batch allocations
    const createdItems = await createAllocationItems(
      client,
      allocation.allocation_id,
      allocationItems
    );

    // 11. Record the allocation audit log
    await recordAuditLog(
      allocatedBy,
      "RESOURCE_ALLOCATED",
      "ALLOCATION",
      allocation.allocation_id,
      null,
      {
        requestId: Number(requestId),
        resourceId: request.resource_id,
        requestedQuantity,
        allocatedQuantity: requestedQuantity,
        batchItems: createdItems,
      },
      null,
      client
    );

    // 12. Record stock reduction for each batch
    for (const item of allocationItems) {
      const originalBatch = batches.find(
        (batch) =>
          Number(batch.batch_id) === Number(item.batchId)
      );

      await recordAuditLog(
        allocatedBy,
        "STOCK_DECREASED",
        "RESOURCE_BATCH",
        item.batchId,
        {
          quantityAvailable: Number(
            originalBatch.quantity_available
          ),
        },
        {
          quantityAvailable:
            Number(originalBatch.quantity_available) -
            item.allocatedQuantity,
        },
        null,
        client
      );
    }

    // 13. Commit all changes together
    await client.query("COMMIT");

    return {
      allocation,
      items: createdItems,
      requestedQuantity,
      allocatedQuantity: requestedQuantity,
    };

  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "Transaction rollback failed:",
        rollbackError.message
      );
    }

    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  allocateRequest,
};
