
// const pool = require("../config/db");

// Get eligible batches and lock their rows during an allocation transaction
const getEligibleBatchesForUpdate = async (
  client,
  resourceId,
  supplierOrganizationId,
  requiredBy
) => {
  const query = `
    SELECT
      rb.batch_id,
      rb.resource_id,
      rb.batch_number,
      rb.quantity_received,
      rb.quantity_available,
      rb.expiry_date,
      rb.storage_requirement,
      rb.minimum_temperature,
      rb.maximum_temperature,
      rb.received_at
    FROM resource_batches rb
    INNER JOIN resources r
      ON rb.resource_id = r.resource_id
    WHERE rb.resource_id = $1
      AND r.organization_id = $2
      AND r.is_active = TRUE
      AND rb.quantity_available > 0
      AND rb.expiry_date IS NOT NULL
      AND (
        $3::date IS NULL
        OR rb.expiry_date >= $3::date
        )
    ORDER BY
      rb.expiry_date ASC NULLS LAST,
      rb.received_at ASC,
      rb.batch_id ASC
    FOR UPDATE OF rb;
  `;

  const result = await client.query(query, [
    resourceId,
    supplierOrganizationId,
    requiredBy || null,
  ]);

  return result.rows;
};

// Reduce available stock safely
const decreaseBatchQuantity = async (
  client,
  batchId,
  allocatedQuantity
) => {
  if (!Number.isInteger(allocatedQuantity) || allocatedQuantity <= 0) {
    throw new Error("Allocated quantity must be a positive integer");
  }

  const query = `
    UPDATE resource_batches
    SET
      quantity_available = quantity_available - $1,
      updated_at = CURRENT_TIMESTAMP
    WHERE batch_id = $2
      AND quantity_available >= $1
    RETURNING batch_id, quantity_available;
  `;

  const result = await client.query(query, [
    allocatedQuantity,
    batchId,
  ]);

  if (result.rowCount === 0) {
    throw new Error("Insufficient batch stock or batch not found");
  }

  return result.rows[0];
};

module.exports = {
  getEligibleBatchesForUpdate,
  decreaseBatchQuantity,
};
