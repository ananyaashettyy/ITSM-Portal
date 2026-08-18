# IT Service Management Portal

A full-stack ITSM service desk built with React, Node.js, Express, and MySQL. It covers the incident lifecycle from report through triage, assignment, resolution, and closure.

## Features

- JWT authentication with bcrypt password hashing
- Role-based access for USER, AGENT, and ADMIN
- Incident creation, ownership, assignment, priority, and workflow controls
- Ticket history and audit events
- SLA deadlines, at-risk/breached monitoring, and admin escalation
- In-app notifications with unread badge
- Knowledge Base search, article views, feedback, and self-service recommendations
- Admin/Agent analytics with status, priority, SLA, resolution, and workload charts
- Responsive React UI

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
        +-- SLA / notifications
        +-- Knowledge Base / analytics
        |
        v
      MySQL
```

## Roles

| Role | Capabilities |
| --- | --- |
| USER | Create and view own tickets, comment, track SLA, use Knowledge Base |
| AGENT | View assigned tickets, progress workflow, resolve tickets, create articles, view analytics |
| ADMIN | Manage the whole queue, assign agents, change priority, close tickets, manage users, view analytics |

The public registration endpoint always creates a USER. Promote or provision AGENT/ADMIN accounts through a protected administrative process or directly in your development database.

## Workflow and SLA

```text
OPEN -> TRIAGED -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED
                         ^          |
                         |          v
                  NEEDS_INFORMATION
```

| Priority | SLA |
| --- | --- |
| CRITICAL | 4 hours |
| HIGH | 8 hours |
| MEDIUM | 24 hours |
| LOW | 48 hours |

The SLA monitor runs every five minutes and creates one at-risk/breach notification per recipient and ticket.

## Setup

Prerequisites: Node.js, npm, and MySQL 8 or newer.

1. Copy `backend/.env.example` to `backend/.env` and set the MySQL password and a long random `JWT_SECRET`.
2. Optionally copy `frontend/.env.example` to `frontend/.env`.
3. Apply the schema from a MySQL client:

   ```sql
   SOURCE backend/db/schema.sql;
   ```

   The current project can also apply the file using the `mysql2` connection configured in `backend/.env`.

4. Install dependencies and start both apps in separate terminals:

   ```powershell
   cd backend
   npm.cmd install
   npm.cmd run dev
   ```

   ```powershell
   cd frontend
   npm.cmd install
   npm.cmd run dev
   ```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:5000`.

## API overview

All routes except registration, login, and health require `Authorization: Bearer <JWT>`.

```text
GET  /api/health
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me

POST /api/tickets
GET  /api/tickets
GET  /api/tickets/:id
GET  /api/tickets/:id/history
POST /api/tickets/:id/comments
PUT  /api/tickets/:id/status
PUT  /api/tickets/:id/priority
PUT  /api/tickets/:id/assign

GET  /api/notifications
GET  /api/notifications/unread-count
PUT  /api/notifications/:id/read

GET  /api/knowledge
GET  /api/knowledge/:id
POST /api/knowledge/:id/feedback
POST /api/knowledge                 (AGENT/ADMIN)

GET  /api/analytics/overview         (AGENT/ADMIN)
GET  /api/users                       (ADMIN)
GET  /api/users/:id                   (ADMIN)
```

Analytics accepts `?days=1`, `?days=7`, `?days=30`, or the default all-time view.

## Verification

```powershell
cd frontend
npm.cmd run lint
npm.cmd run build
```

```powershell
cd backend
node --check server.js
```

Check the API health response at `http://localhost:5000/api/health`, then verify registration, login, ticket creation, workflow transitions, history, SLA, notifications, Knowledge Base search/feedback, and Admin/Agent analytics.

Never commit `.env`, database passwords, JWT secrets, or `node_modules`.
