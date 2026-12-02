# CareExchange

## Healthcare Resource Exchange and Sustainability Platform

**Project type:** Academic software development project\
**Architecture:** RESTful web application\
**Backend:** Node.js, Express.js\
**Database:** PostgreSQL\
**Frontend:** HTML, CSS, Vanilla JavaScript\
**Current development status:** Core backend modules implemented;
frontend integration in progress

------------------------------------------------------------------------

## 1. Project Overview

CareExchange is a healthcare resource exchange platform designed to help
verified healthcare organizations coordinate the sharing and allocation
of available medical resources.

Healthcare facilities may experience shortages of essential supplies
while other facilities have resources that are available for transfer.
CareExchange is intended to provide a centralized platform through which
participating organizations can manage resource information, submit and
review resource requests, allocate available stock, and maintain a
record of resource custody and system activity.

The project emphasizes **controlled resource allocation, traceability,
and concurrency-aware stock handling**.

> **Project status note:** This README describes the project as it
> currently stands in development. Modules marked as implemented have
> been developed, but not all have undergone end-to-end or load testing.
> The allocation engine's concurrent behaviour, in particular, still
> requires formal stress testing.

## 2. Project Objectives

The main objectives of CareExchange are to:

-   Provide a common platform for participating healthcare organizations
    to manage resource availability.
-   Support organization registration and administrator verification.
-   Allow authorized hospital users to create and manage resource
    listings.
-   Provide a workflow for resource requests and administrative review.
-   Allocate available stock using batch-level inventory information and
    a First-Expiry-First-Out (FEFO) selection approach.
-   Maintain custody-event records to improve traceability during
    resource movement.
-   Record important system actions in an audit log.
-   Support future analysis of resource utilization and sustainability.

## 3. Scope

The current project scope includes the following functional areas:

  -----------------------------------------------------------------------
  Area                    Description             Development status
  ----------------------- ----------------------- -----------------------
  Authentication          Hospital registration,  Implemented and tested
                          login, JWT-based        
                          authentication, and     
                          protected profile       
                          access                  

  Hospital management     Organization listing,   Implemented and tested
                          pending verification,   
                          approval, rejection,    
                          and organization        
                          details                 

  Resource management     Create, view, update,   Implemented and tested
                          deactivate, and list    
                          resources within an     
                          organization            

  Resource requests       Submit requests, view   Implemented; testing
                          incoming/outgoing       deferred
                          requests, and review    
                          requests                

  Allocation engine       Allocate stock from     Implemented; functional
                          eligible batches using  and concurrency testing
                          FEFO ordering and       pending
                          database transactions   

  Custody tracking        Record dispatch,        Implemented; testing
                          transit, receipt,       pending
                          delivery, transfer, and 
                          return events           

  Audit logging           Record important        Implemented; testing
                          actions and allow       pending
                          administrators to       
                          retrieve audit records  

  Frontend                Browser-based interface Integration in progress
                          using HTML, CSS, and    
                          Vanilla JavaScript      

  Sustainability tracking Dedicated               Deferred / outside
                          sustainability tracking current implementation
                          module                  
  -----------------------------------------------------------------------

The current MVP does not include a waitlist for requests that cannot be
fulfilled. Requests that cannot be satisfied with eligible available
stock are not intended to be placed into a waitlist.

## 4. Technology Stack

  -----------------------------------------------------------------------
  Layer                               Technology
  ----------------------------------- -----------------------------------
  Frontend                            HTML5, CSS3, Vanilla JavaScript

  Backend runtime                     Node.js

  Backend framework                   Express.js

  Database                            PostgreSQL

  Database driver                     `pg`

  Authentication                      JSON Web Tokens (JWT)

  Password hashing                    `bcryptjs`

  Environment configuration           `dotenv`

  Cross-origin requests               `cors`

  Development server                  `nodemon`

  API development/testing             Postman (used during backend module
                                      testing)
  -----------------------------------------------------------------------

**Frontend framework note:** The frontend is built with plain HTML, CSS,
and JavaScript. React and other frontend frameworks are not part of this
implementation.

## 5. System Architecture

CareExchange follows a layered client-server architecture.

``` text
+------------------------------+
|          Web Browser         |
|      HTML / CSS / JavaScript |
+---------------+--------------+
                |
                | HTTP requests / JSON
                v
+------------------------------+
|       Node.js + Express       |
|                              |
| Routes -> Controllers        |
|        -> Services           |
|        -> Models             |
|                              |
| Authentication Middleware    |
| Validation and Authorization |
+---------------+--------------+
                |
                | SQL queries
                v
+------------------------------+
|          PostgreSQL          |
|                              |
| Organizations and Users      |
| Resources and Resource Batches|
| Requests and Allocations     |
| Custody Events and Audit Logs|
+------------------------------+
```

### Backend organization

The backend is organized into separate layers to keep responsibilities
clear:

-   **Routes:** Define API endpoints and attach middleware.
-   **Controllers:** Receive HTTP requests and return HTTP responses.
-   **Services:** Contain application rules and coordinate multi-step
    operations.
-   **Models:** Execute database queries.
-   **Middleware:** Enforce authentication and role-based access.
-   **Configuration:** Holds database connection configuration.
-   **Utilities:** Contains shared helpers such as token generation.

## 6. Database Design

The current database schema contains the following 14 tables:

  ------------------------------------------------------------------------
                           No. Table                 Purpose
  ---------------------------- --------------------- ---------------------
                             1 `organizations`       Stores registered
                                                     healthcare
                                                     organization details
                                                     and verification
                                                     status

                             2 `users`               Stores user account
                                                     information

                             3 `roles`               Defines application
                                                     roles

                             4 `permissions`         Defines application
                                                     permissions

                             5 `user_roles`          Associates users with
                                                     roles

                             6 `role_permissions`    Associates roles with
                                                     permissions

                             7 `resources`           Stores resource
                                                     listings owned by
                                                     organizations

                             8 `resource_batches`    Stores batch-level
                                                     stock, quantity, and
                                                     expiry information

                             9 `resource_requests`   Stores requests made
                                                     by organizations

                            10 `allocations`         Stores allocation
                                                     records associated
                                                     with requests

                            11 `allocation_items`    Stores the
                                                     batch-level items
                                                     included in an
                                                     allocation

                            12 `custody_events`      Records custody and
                                                     movement events

                            13 `audit_logs`          Records important
                                                     user and system
                                                     actions

                            14 `notifications`       Stores notification
                                                     records
  ------------------------------------------------------------------------

### Inventory and allocation approach

Inventory is represented at both resource and batch level. The
allocation service selects eligible batches in FEFO order: batches with
earlier expiry dates are considered before batches with later expiry
dates.

The allocation workflow uses database transactions and row-level locking
when selecting eligible batches. Stock reduction is performed through a
guarded database update that checks that the batch still has at least
the requested quantity. These mechanisms are intended to reduce the risk
of allocating the same stock to multiple concurrent requests.

**Important:** The design has not yet been validated through the planned
concurrent-load test. The intended validation scenario is to make 50
concurrent requests compete for 20 available units, using varying
requested quantities, and confirm that total allocated stock never
exceeds available stock.

## 7. User Roles and Access Control

The project includes role-based access control. The roles currently
seeded in the database include:

-   **ADMIN:** Manages organization verification and has access to
    administrative functions such as audit-log retrieval.
-   **HOSPITAL_ADMIN:** Manages the resources and request-related
    activities of the user's own organization.

Protected API routes use JWT authentication middleware. Role
restrictions are applied to administrative and hospital-management
operations.

## 8. Implemented API Modules

The backend API is organized under the `/api` prefix.

### Authentication --- `/api/auth`

  -------------------------------------------------------------------------------
  Method                  Endpoint                        Purpose
  ----------------------- ------------------------------- -----------------------
  POST                    `/api/auth/register-hospital`   Register a hospital
                                                          organization and its
                                                          initial user

  POST                    `/api/auth/login`               Authenticate a user and
                                                          issue a JWT

  GET                     `/api/auth/me`                  Retrieve the
                                                          authenticated user's
                                                          profile
  -------------------------------------------------------------------------------

### Hospital management --- `/api/hospitals`

  ------------------------------------------------------------------------------------------
  Method                  Endpoint                                   Purpose
  ----------------------- ------------------------------------------ -----------------------
  GET                     `/api/hospitals`                           List organizations

  GET                     `/api/hospitals/pending`                   List organizations
                                                                     awaiting verification

  GET                     `/api/hospitals/:organizationId`           Retrieve an
                                                                     organization

  PATCH                   `/api/hospitals/:organizationId/approve`   Approve an organization

  PATCH                   `/api/hospitals/:organizationId/reject`    Reject an organization
  ------------------------------------------------------------------------------------------

### Resource management --- `/api/resources`

  -----------------------------------------------------------------------------------------
  Method                  Endpoint                                  Purpose
  ----------------------- ----------------------------------------- -----------------------
  POST                    `/api/resources`                          Create a resource

  GET                     `/api/resources`                          List resources

  GET                     `/api/resources/active`                   List active resources

  GET                     `/api/resources/:resourceId`              Retrieve a resource

  PATCH                   `/api/resources/:resourceId`              Update a resource

  PATCH                   `/api/resources/:resourceId/deactivate`   Deactivate a resource
  -----------------------------------------------------------------------------------------

### Resource requests --- `/api/requests`

  Method   Endpoint                            Purpose
  -------- ----------------------------------- ---------------------------
  POST     `/api/requests`                     Submit a resource request
  GET      `/api/requests/incoming`            View incoming requests
  GET      `/api/requests/outgoing`            View outgoing requests
  GET      `/api/requests/:requestId`          Retrieve a request
  PATCH    `/api/requests/:requestId/review`   Review a request

### Allocation --- `/api/allocations`

The allocation module is mounted under `/api/allocations`. It contains
the transaction-based allocation workflow, including request and batch
checks, FEFO batch selection, stock reduction, allocation records,
allocation items, and audit entries.

### Custody --- `/api/custody`

The custody module is mounted under `/api/custody` and records supported
custody events associated with an allocation.

### Audit --- `/api/audit`

The audit module is mounted under `/api/audit`. Audit-log retrieval is
restricted to administrators.

> The endpoint list above documents the routes established during
> development. For exact request bodies, response formats, and status
> codes, refer to the corresponding route, controller, and service files
> in the source code.

## 9. Local Setup and Installation

### Prerequisites

Install the following software before running the project:

-   Node.js and npm
-   PostgreSQL
-   A code editor such as Visual Studio Code
-   A database client such as pgAdmin (optional)

### Step 1 --- Obtain the project source

Open the project folder in Visual Studio Code. The expected high-level
structure is:

``` text
CareExchange/
├── backend/
│   ├── database/
│   │   └── schema.sql
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/
    ├── index.html
    ├── styles.css
    └── script.js
```

The exact folder contents may change as development continues.

### Step 2 --- Create the PostgreSQL database

Create a database named:

``` sql
CREATE DATABASE careexchange_db;
```

Open the database in pgAdmin or another PostgreSQL client and execute
the project's schema file:

``` text
backend/database/schema.sql
```

Ensure the required role seed data is also present. The current
development database uses the `ADMIN` and `HOSPITAL_ADMIN` roles.

### Step 3 --- Configure environment variables

Create or update `backend/.env` with the database connection details and
JWT secret. For example:

``` env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=careexchange_db
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
```

Use the credentials configured on your own machine. Do not commit `.env`
or real secrets to a public repository.

### Step 4 --- Install backend dependencies

Open a terminal in the `backend` directory and run:

``` bash
npm install
```

### Step 5 --- Start the backend server

For development:

``` bash
npm run dev
```

The backend is configured to use port `5000` by default. If the server
starts successfully, it should be available at:

``` text
http://localhost:5000
```

The root URL may not display a web page if no root route has been
configured. The API is accessed through its `/api/...` endpoints.

### Step 6 --- Open the frontend

Open `frontend/index.html` in a browser using a local development server
or an editor extension such as Live Server.

The frontend API base URL currently expects:

``` text
http://localhost:5000/api
```

If the backend runs on a different host or port, update the API base URL
in `frontend/script.js`.

## 10. Testing and Verification Status

The following backend workflows have been exercised during development:

-   Hospital registration, login, and authenticated profile retrieval.
-   Administrator access to hospital-management endpoints.
-   Hospital approval and rejection workflows.
-   Organization-scoped resource creation, retrieval, update, and
    deactivation.

The following areas have code implemented but still require additional
functional verification:

-   Resource-request workflows.
-   Allocation workflow, including FEFO batch selection and stock
    reduction.
-   Custody-event recording.
-   Audit-log retrieval and verification of audit entries.
-   Full frontend-to-backend integration.
-   Concurrent allocation under simultaneous requests.

### Planned concurrency validation

A key project validation is to simulate 50 simultaneous requests
competing for a stock pool of 20 units. The test should verify that:

1.  Every successful allocation is supported by available batch stock.
2.  The total quantity allocated does not exceed the initial available
    quantity.
3.  A batch cannot be reduced below zero.
4.  Concurrent transactions do not allocate the same units more than
    once.
5.  Requests that cannot be fulfilled are rejected rather than added to
    a waitlist.

The concurrency test should be performed against a controlled test
database, not a production database.

## 11. Current Limitations and Future Work

The following items remain outside the verified scope of the current
implementation:

-   Complete end-to-end testing of all modules.
-   Stress testing and measurement of concurrent allocation behaviour.
-   Verification of all frontend interactions against live API
    responses.
-   Cold-chain compatibility checks. The current database does not
    contain a dedicated recipient storage-capability table, so this
    validation is not currently implemented.
-   A dedicated sustainability-tracking module, which has been deferred.
-   Production hardening, deployment configuration, monitoring, and
    security review.

These limitations are documented to distinguish implemented code from
functionality that still needs validation or further development.

## 12. Security Considerations

-   Passwords are hashed using `bcryptjs`; plaintext passwords should
    not be stored.
-   JWTs are used to authenticate protected API requests.
-   Role-based middleware restricts access to administrative and
    hospital functions.
-   Database operations involving allocation and stock changes use
    transactions.
-   Environment variables are used for database credentials and JWT
    configuration.
-   Secrets, access tokens, and real user credentials should not be
    committed to source control.
-   Before deployment, authentication and authorization should be
    reviewed and strengthened, including checking current organization
    and account status for sensitive operations.

## 13. Academic Demonstration Guide

For a project demonstration, the following sequence presents the main
implemented workflows:

1.  Start PostgreSQL and the Node.js backend.
2.  Open the frontend in a browser.
3.  Demonstrate hospital registration and login.
4.  Demonstrate administrator review of a hospital registration.
5.  Log in as a verified hospital administrator.
6.  Create and manage a resource listing.
7.  Explain the resource-request workflow.
8.  Explain how batch-level stock is selected using FEFO.
9.  Explain how transactions and row-level locks are used to protect
    stock during allocation.
10. Show how custody events and audit records support traceability.

Where a module has not yet been fully tested, present it as implemented
but awaiting verification rather than as a completed, validated
workflow.

## 14. Conclusion

CareExchange provides the foundation for a healthcare resource exchange
platform with organization verification, resource management, request
handling, transaction-based allocation, custody tracking, and audit
logging.

A central technical focus is the safe allocation of limited inventory
when multiple requests may arrive at the same time. The current
implementation uses PostgreSQL transactions, row-level locking, guarded
stock updates, and FEFO batch ordering to address this challenge.
Further concurrency testing and end-to-end verification are required
before the platform can be considered production-ready.

------------------------------------------------------------------------

**Prepared for academic project review.**\
**Project:** CareExchange --- Healthcare Resource Exchange and
Sustainability Platform
