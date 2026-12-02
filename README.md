# Orderly — Digital Order Management

A responsive React + Vite starter for a small digital ordering/admin system.

## Features
- Dashboard overview with revenue, order and product metrics
- Sidebar navigation, header and footer
- Product list with search and add-product form
- Order list with search, create-order form and status updates
- Responsive desktop and mobile layout
- API-backed login/logout with an eight-hour session and role-based page and action controls
- Users, roles, permissions and stores loaded and saved through the backend API
- Session token saved in session storage for the current tab
- Multiple stores with separate products, orders, dashboard totals, and invoice contact details
- Store contact details saved in PostgreSQL; selection, products and orders cached in session storage

## Requirements
- Node.js 22 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Build

```bash
npm run build
```

## Backend connection

Start `digital-order-backend` with `npm run start:dev`, then start this frontend
with `npm run dev`. The backend's PostgreSQL connection must be available using
its existing `.env` database settings. Open the frontend, sign in with the demo
administrator below, and open **Users**.

Vite forwards `/api` to `http://localhost:3000` and removes the `/api` prefix.
Copy `.env.example` to `.env` to override `API_PROXY_TARGET` for another backend
port. Restart Vite after changing environment variables.

User listing, creation, editing and deletion now call the backend. A blank edit
password keeps the current password. Users persist to the backend's
`data/users.json` (or `USERS_DATA_FILE`), independently of PostgreSQL. A new backend
starts with an empty user list. Loading failures offer Retry; failed saves leave
the form open and display the server error. Passwords are hashed on the server.

The **Roles** page uses the API for listing, creating, updating and deleting roles.
Descriptions and all eight built-in permission checkboxes persist to PostgreSQL.
The Users page role dropdown uses these same backend role IDs; create a role first
if the database is empty. Local demo roles are not migrated. Users with an old
local role ID must be edited to choose a backend role. Assigned roles cannot be deleted.

The **Permissions** page uses PostgreSQL CRUD through `/api/permissions`.
The eight built-in permissions are created on backend startup without overwriting
edited names/descriptions. Their keys are permanent and built-ins cannot be deleted.
Custom permissions can be created, edited and assigned to roles. Remove a custom
permission from every role before deleting it; both the UI and API protect assignments.

The frontend maps `name` to `role` and sends role `permissionIds`. The API keeps
built-in boolean flags compatible (`stores.manage` maps to `store_manager`) and
stores custom permission keys separately. Unknown permission assignments return 400.

| Method | Permission endpoint | Body |
| --- | --- | --- |
| GET | `/permissions` | List all permissions |
| GET | `/permissions/reports.view` | Get one permission |
| POST | `/permissions` | `{ "key": "reports.view", "name": "View reports", "description": "Reporting" }` |
| PATCH | `/permissions/reports.view` | `{ "name": "Updated name", "description": "Updated details" }` |
| DELETE | `/permissions/reports.view` | Delete an unassigned custom permission |

Keys are lowercase strings (maximum 100 characters), not UUIDs, and cannot be renamed.
Names require 1–100 characters and are unique ignoring case. Descriptions allow
up to 250 characters. Validation errors return 400, missing records 404, and
duplicates/protected deletions 409. Assignment deletion checks currently occur
at the service level, without a database foreign key to role JSON permission keys.

For production, proxy `/api` to the backend, or set `VITE_API_BASE_URL` to its public
URL before building. For direct cross-origin requests, set the backend's
`FRONTEND_ORIGIN` to your frontend origin (comma-separated for multiple origins).
The Vite development proxy is not included in the production build.

Run `npm test` for frontend utility tests. After building the backend with
`npm run build` in its directory, run `npm run test:integration` here to exercise
the frontend API client through the actual Vite proxy against Nest. Integration
tests use temporary user storage and do not require PostgreSQL.

With both servers running, `npm run test:roles:integration` verifies the role client
through the live proxy and PostgreSQL, using temporary role/user records that it
removes afterward. Override `TEST_API_BASE_URL` if the proxy is not on port 5173.

`npm run test:permissions:integration` checks permission CRUD, custom role assignments,
built-in protection and deletion restrictions against the same running servers.
It removes its temporary test permission and role afterward.

Login uses `POST /api/auth/login`. Backend-managed users with an active account
and a valid backend role can sign in with their own password. The returned role
controls frontend access. Resource endpoints remain publicly accessible.

## Suggested next steps
1. Connect products and orders to backend APIs.
2. Enforce permissions on resource endpoints.
3. Add product edit/delete and order detail pages.
4. Add pagination, filters and date-range reporting.
5. Persist data in a database through your API.

Products and orders still use local data. Real payment processing is not included.

## Demo login

In local development, sign in with `olivia@example.com` (Administrator) or
`sokha@example.com` (Staff). Both demo accounts use `Orderly123!`.
The backend disables built-in demo accounts with `NODE_ENV=production`.

Administrators manage backend users, roles and permissions through the API-backed
management pages. Backend edits do not change the demo login accounts.
Sessions expire after eight hours, survive refreshes in the current tab, and are
cleared on logout or when the backend restarts. The backend verifies passwords
with scrypt. Run the checks with `npm test`.

## Multiple stores

Administrators can open **Stores** to add or edit store locations and contact details.
Use the header store selector or **Use store** on a store card to switch locations.
Each store has its own products, orders, dashboard totals, and invoice details.
Existing demo products and orders belong to **Main Store**; new stores start empty.
Users and roles are shared across locations, and signed-in users can switch stores.
Store management requires the `stores.manage` permission, assigned to the demo administrator.
Only empty stores can be deleted, and at least one store must remain.

Store details persist in PostgreSQL and are shared across browsers. The header
selector, Stores cards and invoice contact details use the same API records.
Selection and product/order records remain in this tab's session storage.

On first connection, browser stores are imported with an optional stable `legacyId`.
Existing server IDs/import IDs take precedence; otherwise a matching unique store
name is reused. Products/orders and the active selection are remapped to server
UUIDs. Server contact details remain authoritative when a matching store exists.
The migration marker prevents later refreshes from recreating deleted stores.
If the server database is empty, cached stores can be imported again.

Stores from another browser may be refreshed with **Refresh** on the Stores page.
Load failures offer Retry, failed saves keep the form open, and deletion failures
appear on the page. The UI prevents deletion of stores containing this workspace's
products/orders. Since those records are still local, the server cannot check data
held in other browsers; it enforces the final-store rule in a PostgreSQL transaction.
Concurrent deletes cannot remove every store. Records for externally removed stores
remain in session storage and are never reassigned to an unrelated location.

| Method | Store endpoint | Result |
| --- | --- | --- |
| GET | `/stores` | List locations |
| GET | `/stores/:id` | Get one UUID-identified store |
| POST | `/stores` | Create a store, 201 |
| PATCH | `/stores/:id` | Update supplied contact fields, 200 |
| DELETE | `/stores/:id` | Delete while preserving one remaining store, 204 |

Create body example:

```json
{ "name": "Branch Store", "address": "123 Main Street", "phone": "012345678", "email": "branch@example.com" }
```

Names are required, unique ignoring case and limited to 100 characters. Address,
phone and email are optional (250/40/150 characters respectively); empty strings
clear contact details. Invalid input returns 400, missing stores 404, and duplicate
names/import IDs or final-store deletion 409. `legacyId` is optional on create only.

Run `npm test` for data/API checks. After building the backend, run
`npm run test:stores:integration` here with working PostgreSQL `.env` settings.
It starts its own Nest/Vite servers and uses an isolated temporary database schema
to verify CRUD, browser migration and concurrent deletion protection.
#   O r d e r - r e a c t  
 