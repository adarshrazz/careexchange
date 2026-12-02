
const pool = require("../config/db");

const {
  createCustodyEvent,
  getCustodyHistory,
  getAllocationParties,
} = require("../models/custodyModel");

const { recordAuditLog } = require("./auditService");

const ALLOWED_EVENT_TYPES = [
  "DISPATCHED",
  "IN_TRANSIT",
  "RECEIVED",
  "DELIVERED",
  "TRANSFERRED",
  "RETURNED",
];

const recordCustodyEvent = async (
  allocationId,
  userId,
  organizationId,
  eventType,
  fromOrganizationId,
  toOrganizationId,
  eventNotes = null
) => {
  if (
    !Number.isInteger(Number(allocationId)) ||
    Number(allocationId) <= 0
  ) {
    const error = new Error("Invalid allocation ID");
    error.statusCode = 400;
    throw error;
  }

  if (!ALLOWED_EVENT_TYPES.includes(eventType)) {
    const error = new Error("Invalid custody event type");
    error.statusCode = 400;
    throw error;
  }

  const parties = await getAllocationParties(allocationId);

  if (!parties) {
    const error = new Error("Allocation not found");
    error.statusCode = 404;
    throw error;
  }

  const supplierId = Number(parties.supplier_organization_id);
  const requesterId = Number(parties.requesting_organization_id);

  if (
    Number(organizationId) !== supplierId &&
    Number(organizationId) !== requesterId
  ) {
    const error = new Error(
      "You are not authorized to record custody for this allocation"
    );
    error.statusCode = 403;
    throw error;
  }

  if (
    fromOrganizationId == null &&
    toOrganizationId == null
  ) {
    const error = new Error(
      "At least one custody organization is required"
    );
    error.statusCode = 400;
    throw error;
  }

  const involvedOrganizations = [
    fromOrganizationId,
    toOrganizationId,
  ]
    .filter((id) => id != null)
    .map(Number);

  if (
    involvedOrganizations.some(
      (id) => id !== supplierId && id !== requesterId
    )
  ) {
    const error = new Error(
      "Custody organizations must belong to this allocation"
    );
    error.statusCode = 400;
    throw error;
  }

  // Save the custody event and its audit log together
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const event = await createCustodyEvent(
      allocationId,
      fromOrganizationId,
      toOrganizationId,
      userId,
      eventType,
      eventNotes,
      client
    );

    // Record custody activity in the audit log
    await recordAuditLog(
      userId,
      `CUSTODY_${eventType}`,
      "CUSTODY_EVENT",
      event.custody_event_id,
      null,
      {
        allocationId: Number(allocationId),
        fromOrganizationId,
        toOrganizationId,
        eventType,
        eventNotes,
      },
      null,
      client
    );

    await client.query("COMMIT");

    return event;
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

const getAllocationCustodyHistory = async (
  allocationId,
  organizationId
) => {
  if (
    !Number.isInteger(Number(allocationId)) ||
    Number(allocationId) <= 0
  ) {
    const error = new Error("Invalid allocation ID");
    error.statusCode = 400;
    throw error;
  }

  const parties = await getAllocationParties(allocationId);

  if (!parties) {
    const error = new Error("Allocation not found");
    error.statusCode = 404;
    throw error;
  }

  if (
    Number(organizationId) !== Number(parties.supplier_organization_id) &&
    Number(organizationId) !== Number(parties.requesting_organization_id)
  ) {
    const error = new Error(
      "You are not authorized to view this custody history"
    );
    error.statusCode = 403;
    throw error;
  }

  return await getCustodyHistory(allocationId);
};

module.exports = {
  recordCustodyEvent,
  getAllocationCustodyHistory,
};
