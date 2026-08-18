# IT Service Management Portal

IT Service Management (ITSM) Portal is a full-stack, enterprise-style service desk for managing incidents, ticket workflows, SLA compliance, notifications, knowledge-base resources, audit history, and operational analytics.

## Features

- JWT authentication with bcrypt password hashing
- Role-based access for USER, AGENT, and ADMIN
- Incident creation, ownership, assignment, priority, and workflow controls
- Validated ticket history and audit events
- Priority-based SLA deadlines, at-risk/breached monitoring, notifications, and escalation
- Knowledge Base search, categories, popularity, helpfulness feedback, and recommendations
- Admin/Agent analytics and filtered reports with Recharts and CSV export
- Server-side ticket search, filters, sorting, pagination, and SLA count cards
- Admin user activation, role management, and audit-log review
- Responsive React UI with loading, empty, and error states

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS, Recharts |
| Backend | Node.js, Express, REST APIs, JWT, bcryptjs, Helmet |
| Database | MySQL 8+, mysql2 |
| Automation | node-cron SLA monitoring, notifications, escalation |
| Tools | npm, Git, GitHub, Postman/browser DevTools |

## Architecture

```text
React + Vite frontend
        |
        | REST API / JWT
        v
Node.js + Express backend
        |
        +-- Authentication / RBAC
        +-- Tickets / workflow / history
        +-- SLA / notifications / escalation
        +-- Knowledge Base / analytics / reports
        +-- User management / audit logs
        |
        v
      MySQL
```

The frontend and backend are intentionally separated:

```text
itsm-portal/
├── frontend/src/components, pages, services
├── backend/controllers, middleware, models, routes, services
├── backend/db/schema.sql
├── backend/db/migrate.js
└── docs/QA_CHECKLIST.md, DEMO_SCENARIO.md
```

## Roles

| Role | Capabilities |
| --- | --- |
| USER | Create and view own tickets, add comments, track SLA, use the Knowledge Base |
| AGENT | View assigned tickets, progress workflow, resolve tickets, create articles, view analytics and reports |
| ADMIN | View the whole queue, assign agents, change priority, close tickets, manage users, view analytics/reports/audit logs |

Public registration always creates a USER. Provision AGENT and ADMIN accounts through a protected administrative process or directly in a local development database. Do not commit demo passwords.

## Ticket workflow

```text
OPEN -> TRIAGED -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED
                                      |
                                      v
                             NEEDS_INFORMATION
                                      |
                                      v
                                IN_PROGRESS
```

The backend validates both the transition and the caller's role. Resolution details are required before `RESOLVED`, and only an ADMIN can close a resolved ticket.

## SLA system

| Priority | Initial SLA |
| --- | --- |
| CRITICAL | 4 hours |
| HIGH | 8 hours |
| MEDIUM | 24 hours |
| LOW | 48 hours |

The system creates a deadline when a ticket is created or reprioritized. A scheduled monitor checks for approaching and breached deadlines, creates recipient notifications, records audit events, and escalates breaches to administrators.

## Database setup

Prerequisites: Node.js, npm, and MySQL 8 or newer.

1. Create the database and schema from a MySQL client:

   ```powershell
   mysql -u root -p
   ```

   ```sql
   CREATE DATABASE IF NOT EXISTS itsm_portal;
   USE itsm_portal;
   SOURCE backend/db/schema.sql;
   ```

2. Create `backend/.env` using the variables shown below and set the local MySQL password and a long random JWT secret.
3. For an existing Day 1–14 database, run the safe migration helper:

   ```powershell
   cd backend
   node db/migrate.js
   ```

## Environment variables

Backend (`backend/.env`):

```dotenv
PORT=5000
CLIENT_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_NAME=itsm_portal
DB_USER=root
DB_PASSWORD=
JWT_SECRET=
JWT_EXPIRES_IN=1d
```

Frontend (`frontend/.env`):

```dotenv
VITE_API_URL=http://localhost:5000/api
```

All `.env` files, credentials, logs, dependency folders, and build output are ignored by Git. Keep your local environment values on your machine and share configuration through this README or a secure secret manager.

## Installation and running

Start the backend in one terminal:

```powershell
cd backend
npm.cmd install
npm.cmd run dev
```

Start the frontend in another terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:5000`.

## API overview

All routes except registration, login, and health require `Authorization: Bearer <JWT>`.

```text
GET    /api/health
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

POST   /api/tickets
GET    /api/tickets
GET    /api/tickets/:id
GET    /api/tickets/:id/history
POST   /api/tickets/:id/comments
PUT    /api/tickets/:id/status
PUT    /api/tickets/:id/priority
PUT    /api/tickets/:id/assign

GET    /api/notifications
GET    /api/notifications/unread-count
PUT    /api/notifications/:id/read

GET    /api/knowledge
GET    /api/knowledge/:id
POST   /api/knowledge/:id/feedback
POST   /api/knowledge                 (AGENT/ADMIN)

GET    /api/analytics/overview         (AGENT/ADMIN)
GET    /api/reports/tickets            (AGENT/ADMIN)
GET    /api/users                       (ADMIN)
GET    /api/users/:id                   (ADMIN)
PATCH  /api/users/:id/role             (ADMIN)
PATCH  /api/users/:id/status           (ADMIN)
GET    /api/audit                       (ADMIN)
```

`GET /api/tickets` accepts `search`, `status`, `priority`, `category`, `assignment`, `assigned_to`, `sort`, `page`, and `limit`. Reports accept `from`, `to` (`YYYY-MM-DD`), `status`, `priority`, and `agent`. Knowledge Base accepts `search`, `category`, and `sort=recent|popular|helpful`.

## Verification and QA

Run the database/schema check:

```powershell
cd backend
npm.cmd test
```

Run frontend checks:

```powershell
cd frontend
npm.cmd run lint
npm.cmd run build
```

Check API health at `http://localhost:5000/api/health`, then follow the complete user, agent, and admin scenarios in [docs/QA_CHECKLIST.md](docs/QA_CHECKLIST.md). The reusable VPN incident walkthrough is in [docs/DEMO_SCENARIO.md](docs/DEMO_SCENARIO.md).

Dependency checks used for this release:

```powershell
cd backend
npm.cmd audit --omit=dev
npm.cmd outdated

cd ..\frontend
npm.cmd audit --omit=dev
npm.cmd outdated
```

## Screenshots

Capture sanitized Login, User Dashboard, Create Ticket, Ticket Details/History, Admin Dashboard, SLA/Notifications, Knowledge Base, Analytics, User Management, Audit Log, and Reports screens under `docs/screenshots/` before publishing a public portfolio. Never include passwords, JWTs, database credentials, or personal information.

## Future enhancements

These are intentionally not presented as current features:

- AI-powered ticket classification and categorization
- Predictive SLA breach detection and incident summarization
- Automated remediation and infrastructure monitoring integrations
- ServiceNow, email, and Microsoft Teams integrations
- Advanced AIOps correlation and observability

## Resume description

> IT Service Management (ITSM) Portal — Developed a full-stack enterprise-style ITSM platform using React.js, Node.js/Express.js, and MySQL for incident management, role-based access control, configurable ticket workflows, priority-based SLA tracking, automated escalation and notifications, knowledge-base self-service, audit logging, and operational analytics.

## Interview summary

I developed an ITSM Portal to simulate an enterprise service desk. Users create and track incidents, agents manage assigned tickets through a controlled lifecycle, and administrators manage users, assignments, SLAs, notifications, audit logs, and operational reporting. The backend uses Node.js/Express with MySQL, while the frontend uses React. Workflow transitions and SLA handling are enforced on the backend rather than relying only on the UI.

## Security notes

Never commit `.env`, database passwords, JWT secrets, API keys, `node_modules`, logs, or build output. Public registration cannot create privileged roles, protected routes enforce authorization server-side, inactive accounts are rejected, and SQL sort/filter inputs are validated against allowlists.
