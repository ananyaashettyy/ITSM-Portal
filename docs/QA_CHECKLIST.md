# Day 15 QA checklist

Run the database check and application checks before a demo:

```powershell
cd backend
npm.cmd test
node db/migrate.js
```

In separate terminals, start the API and frontend:

```powershell
cd backend
npm.cmd run dev
```

```powershell
cd frontend
npm.cmd run dev
```

## API and security checks

- Open `http://localhost:5000/api/health`; it should report `status: ok` and `database: connected`.
- Register and log in as a USER, then create a ticket and verify its SLA deadline, history, notifications, Knowledge Base recommendations, and comments.
- Use dedicated local AGENT and ADMIN accounts to exercise assignment, workflow transitions, reports, user management, and audit logs.
- Confirm `OPEN -> CLOSED` and `CLOSED -> OPEN` are rejected by the API.
- Confirm USER tokens receive `403` for `/api/users`, `/api/audit`, and `/api/reports/tickets`.
- Deactivate a test account as ADMIN and confirm subsequent login returns a clear deactivation message.
- Verify search, status/priority/assignment filters, sorting, pagination, date reports, and CSV export.

Do not use personal passwords or real customer data in a demo. Create temporary local accounts and remove them after testing.

## Browser checks

- Review the browser console and Network tab while logging in, creating a ticket, changing status, loading notifications, and opening reports.
- Check desktop, tablet, and mobile layouts for ticket rows, filters, cards, charts, and navigation.
- Capture portfolio screenshots only after replacing names, emails, ticket descriptions, and tokens with safe demo data.
