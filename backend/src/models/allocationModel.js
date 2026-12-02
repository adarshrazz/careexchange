
const getRequestForAllocation = async (client, requestId) => {
  const query = `
    SELECT
      rr.request_id,
      rr.requesting_organization_id,
      rr.resource_id,
      rr.requested_quantity,
      rr.required_by,
      rr.status,
      r.organization_id AS supplier_organization_id,
      r.is_active AS resource_is_active
    FROM resource_requests rr
    INNER JOIN resources r
      ON rr.resource_id = r.resource_id
    WHERE rr.request_id = $1
    FOR UPDATE OF rr;
  `;

  const result = await client.query(query, [requestId]);

  return result.rows[0] || null;
};





const createAllocation = async (
  client,
  requestId,
  allocatedBy,
  notes = null
) => {
  const query = `
    INSERT INTO allocations (
      request_id,
      allocated_by,
      notes
    )
    VALUES ($1, $2, $3)
    RETURNING *;
  `;

  const result = await client.query(query, [
    requestId,
    allocatedBy,
    notes,
  ]);

  return result.rows[0];
};

const createAllocationItems = async (
  client,
  allocationId,
  items
) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one allocation item is required");
  }

  const createdItems = [];

  for (const item of items) {
  if (
    !Number.isInteger(item.allocatedQuantity) ||
    item.allocatedQuantity <= 0
  ) {
    throw new Error("Invalid allocation item quantity");
  }

if (
  !Number.isInteger(Number(item.batchId)) ||
  Number(item.batchId) <= 0
) {
  throw new Error("Invalid batch ID");
}
  const query = `  
      INSERT INTO allocation_items (
        allocation_id,
        batch_id,
        allocated_quantity
      )
      VALUES ($1, $2, $3)
      RETURNING *;
    `;

    const result = await client.query(query, [
      allocationId,
      item.batchId,
      item.allocatedQuantity,
    ]);

    createdItems.push(result.rows[0]);
  }

  return createdItems;
};

// Check whether a request has already been allocated
const getAllocationByRequestId = async (client, requestId) => {
  const query = `
    SELECT allocation_id
    FROM allocations
    WHERE request_id = $1;
  `;

  const result = await client.query(query, [requestId]);
  return result.rows[0] || null;
};

module.exports = {
  getRequestForAllocation,  
  createAllocation,
  createAllocationItems,
  getAllocationByRequestId
};
