-- ==========================================
-- CAREEXCHANGE DATABASE SCHEMA
-- MODULE 1: ORGANIZATIONS AND AUTHENTICATION
-- ==========================================

CREATE TABLE organizations (
    organization_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name VARCHAR(150) NOT NULL,
    license_number VARCHAR(100) NOT NULL UNIQUE,

    organization_type VARCHAR(50) NOT NULL,

    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,

    address TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED')),

    verified_by BIGINT,
    verified_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- USERS TABLE
-- ==========================================

CREATE TABLE users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    organization_id BIGINT
        REFERENCES organizations(organization_id),

    full_name VARCHAR(150) NOT NULL,

    email VARCHAR(255) NOT NULL UNIQUE,

    password_hash TEXT NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    last_login TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- ROLES TABLE
-- ==========================================

CREATE TABLE roles (
    role_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT
);

-- ==========================================
-- PERMISSIONS TABLE
-- ==========================================

CREATE TABLE permissions (
    permission_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    permission_key VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

-- ==========================================
-- USER ROLES MAPPING
-- ==========================================

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL
        REFERENCES users(user_id) ON DELETE CASCADE,

    role_id BIGINT NOT NULL
        REFERENCES roles(role_id) ON DELETE RESTRICT,

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, role_id)
);

-- ==========================================
-- ROLE PERMISSIONS MAPPING
-- ==========================================

CREATE TABLE role_permissions (
    role_id BIGINT NOT NULL
        REFERENCES roles(role_id) ON DELETE CASCADE,

    permission_id BIGINT NOT NULL
        REFERENCES permissions(permission_id) ON DELETE CASCADE,

    PRIMARY KEY (role_id, permission_id)
);


INSERT INTO roles (role_name, description)
VALUES
    ('ADMIN', 'Platform administrator'),
    ('HOSPITAL_ADMIN', 'Hospital administrator');


-- ==========================================
-- MODULE 2: RESOURCE MANAGEMENT
-- RESOURCES TABLE
-- ==========================================

CREATE TABLE resources (
    resource_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    organization_id BIGINT NOT NULL
        REFERENCES organizations(organization_id)
        ON DELETE RESTRICT,

    resource_name VARCHAR(150) NOT NULL,

    category VARCHAR(80) NOT NULL,

    description TEXT,

    unit VARCHAR(30) NOT NULL DEFAULT 'UNIT',

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- RESOURCE BATCHES TABLE
-- ==========================================

CREATE TABLE resource_batches (
    batch_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    resource_id BIGINT NOT NULL
        REFERENCES resources(resource_id)
        ON DELETE RESTRICT,

    batch_number VARCHAR(100) NOT NULL,

    quantity_received INTEGER NOT NULL
        CHECK (quantity_received > 0),

    quantity_available INTEGER NOT NULL
        CHECK (
            quantity_available >= 0
            AND quantity_available <= quantity_received
        ),

    expiry_date DATE,

    storage_requirement VARCHAR(30) NOT NULL DEFAULT 'STANDARD'
        CHECK (
            storage_requirement IN (
                'STANDARD',
                'TEMPERATURE_CONTROLLED',
                'COLD_CHAIN'
            )
        ),

    minimum_temperature NUMERIC(5,2),

    maximum_temperature NUMERIC(5,2),

    received_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (resource_id, batch_number),

    CHECK (
        (minimum_temperature IS NULL AND maximum_temperature IS NULL)
        OR
        (
            minimum_temperature IS NOT NULL
            AND maximum_temperature IS NOT NULL
            AND minimum_temperature <= maximum_temperature
        )
    )
);


-- ==========================================
-- RESOURCE MANAGEMENT INDEXES
-- ==========================================

CREATE INDEX idx_resources_organization
ON resources(organization_id);

CREATE INDEX idx_resources_category
ON resources(category);

CREATE INDEX idx_resource_batches_resource
ON resource_batches(resource_id);

CREATE INDEX idx_resource_batches_expiry
ON resource_batches(expiry_date)
WHERE expiry_date IS NOT NULL;



CREATE INDEX idx_users_organization
ON users(organization_id);

CREATE INDEX idx_user_roles_role
ON user_roles(role_id);




-- ==========================================
-- MODULE 3: RESOURCE REQUEST MANAGEMENT
-- ==========================================

CREATE TABLE resource_requests (
    request_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    requesting_organization_id BIGINT NOT NULL
        REFERENCES organizations(organization_id)
        ON DELETE RESTRICT,

    resource_id BIGINT NOT NULL
        REFERENCES resources(resource_id)
        ON DELETE RESTRICT,

    requested_quantity INTEGER NOT NULL
        CHECK (requested_quantity > 0),

    request_reason TEXT NOT NULL,

    required_by DATE,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'APPROVED',
                'REJECTED',
                'CANCELLED'
            )
        ),

    reviewed_by BIGINT
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    reviewed_at TIMESTAMPTZ,

    rejection_reason TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- RESOURCE REQUEST INDEXES
-- ==========================================

CREATE INDEX idx_requests_organization
ON resource_requests(requesting_organization_id);

CREATE INDEX idx_requests_resource
ON resource_requests(resource_id);

CREATE INDEX idx_requests_status
ON resource_requests(status);

CREATE INDEX idx_requests_created_at
ON resource_requests(created_at);



-- ==========================================
-- MODULE 4: ALLOCATION MANAGEMENT
-- ALLOCATIONS TABLE
-- ==========================================

CREATE TABLE allocations (
    allocation_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    request_id BIGINT NOT NULL UNIQUE
        REFERENCES resource_requests(request_id)
        ON DELETE RESTRICT,

    allocated_by BIGINT NOT NULL
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    allocated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    notes TEXT
);


-- ==========================================
-- ALLOCATION ITEMS TABLE
-- ==========================================

CREATE TABLE allocation_items (
    allocation_item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    allocation_id BIGINT NOT NULL
        REFERENCES allocations(allocation_id)
        ON DELETE RESTRICT,

    batch_id BIGINT NOT NULL
        REFERENCES resource_batches(batch_id)
        ON DELETE RESTRICT,

    allocated_quantity INTEGER NOT NULL
        CHECK (allocated_quantity > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (allocation_id, batch_id)
);


-- ==========================================
-- ALLOCATION INDEXES
-- ==========================================

CREATE INDEX idx_allocations_allocated_by
ON allocations(allocated_by);

CREATE INDEX idx_allocations_allocated_at
ON allocations(allocated_at);

CREATE INDEX idx_allocation_items_batch
ON allocation_items(batch_id);



-- ==========================================
-- MODULE 5: CUSTODY TRACKING
-- ==========================================

CREATE TABLE custody_events (
    custody_event_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    allocation_id BIGINT NOT NULL
        REFERENCES allocations(allocation_id)
        ON DELETE RESTRICT,

    from_organization_id BIGINT
        REFERENCES organizations(organization_id)
        ON DELETE RESTRICT,

    to_organization_id BIGINT
        REFERENCES organizations(organization_id)
        ON DELETE RESTRICT,

    recorded_by BIGINT NOT NULL
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    event_type VARCHAR(30) NOT NULL
        CHECK (
            event_type IN (
                'DISPATCHED',
                'IN_TRANSIT',
                'RECEIVED',
                'DELIVERED',
                'TRANSFERRED',
                'RETURNED'
            )
        ),

    event_notes TEXT,

    event_timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CHECK (
        from_organization_id IS NULL
        OR to_organization_id IS NULL
        OR from_organization_id <> to_organization_id
    )
);


-- ==========================================
-- AUDIT LOGS TABLE
-- ==========================================

CREATE TABLE audit_logs (
    audit_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    action VARCHAR(100) NOT NULL,

    entity_type VARCHAR(100) NOT NULL,

    entity_id BIGINT,

    old_values JSONB,

    new_values JSONB,

    ip_address INET,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);



-- ==========================================
-- NOTIFICATIONS TABLE
-- ==========================================

CREATE TABLE notifications (
    notification_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    title VARCHAR(150) NOT NULL,

    message TEXT NOT NULL,

    notification_type VARCHAR(50) NOT NULL,

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    read_at TIMESTAMPTZ
);



-- ==========================================
-- MODULE 5: INDEXES
-- ==========================================

CREATE INDEX idx_custody_allocation
ON custody_events(allocation_id);

CREATE INDEX idx_custody_timestamp
ON custody_events(event_timestamp);

CREATE INDEX idx_audit_user
ON audit_logs(user_id);

CREATE INDEX idx_audit_entity
ON audit_logs(entity_type, entity_id);

CREATE INDEX idx_audit_created
ON audit_logs(created_at);

CREATE INDEX idx_notifications_user
ON notifications(user_id);

CREATE INDEX idx_notifications_unread
ON notifications(user_id, created_at)
WHERE is_read = FALSE;
