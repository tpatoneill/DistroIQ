# DistroIQ — Shared Agent Context

> Every agent on this project must read this file before writing a single line of code.
> Do not deviate from the data models, API contracts, or folder structure defined here.

---

## App overview

**Name:** DistroIQ
**Purpose:** Sales & order analytics platform for distribution teams
**Data source:** Snowflake (read-only — never write to Snowflake)
**Backend:** Node.js + Express
**Frontend:** React + Zustand + Recharts
**Auth:** JWT with role-based access (admin, analyst, viewer)
**Reports:** PDF export via Puppeteer
**AI:** Anthropic Claude API for insights and forecasting
**Scheduled reports:** node-cron + Nodemailer

---

## Snowflake connection

```js
// backend/src/db/snowflake.js
const snowflake = require('snowflake-sdk');

const connection = snowflake.createConnection({
  account:   process.env.SNOWFLAKE_ACCOUNT,
  username:  process.env.SNOWFLAKE_USER,
  password:  process.env.SNOWFLAKE_PASSWORD,
  database:  process.env.SNOWFLAKE_DATABASE,
  warehouse: process.env.SNOWFLAKE_WAREHOUSE,
  schema:    process.env.SNOWFLAKE_SCHEMA,
  role:      process.env.SNOWFLAKE_ROLE,
});
```

All queries are read-only SELECT statements. Never INSERT, UPDATE, or DELETE.
Cache query results in Redis (or in-memory Map for MVP) with 5-minute TTL.

---

## Assumed Snowflake schema

Agents must write queries against these tables:

### ORDERS
```
ORDER_ID        VARCHAR   PK
ACCOUNT_ID      VARCHAR   FK → ACCOUNTS
ORDER_DATE      DATE
SHIP_DATE       DATE
STATUS          VARCHAR   ('pending','processing','fulfilled','delayed','cancelled')
TOTAL_VALUE     NUMBER
LINE_ITEMS      NUMBER    (count of line items)
REGION          VARCHAR
REP_ID          VARCHAR   FK → REPS
WAREHOUSE_ID    VARCHAR
```

### ORDER_LINES
```
LINE_ID         VARCHAR   PK
ORDER_ID        VARCHAR   FK → ORDERS
PRODUCT_ID      VARCHAR   FK → PRODUCTS
QUANTITY        NUMBER
UNIT_PRICE      NUMBER
DISCOUNT_PCT    NUMBER
```

### ACCOUNTS
```
ACCOUNT_ID      VARCHAR   PK
ACCOUNT_NAME    VARCHAR
REGION          VARCHAR
TIER            VARCHAR   ('A','B','C')
LAST_ORDER_DATE DATE
REP_ID          VARCHAR
```

### PRODUCTS
```
PRODUCT_ID      VARCHAR   PK
PRODUCT_NAME    VARCHAR
CATEGORY        VARCHAR
UNIT_PRICE      NUMBER
```

### REPS
```
REP_ID          VARCHAR   PK
REP_NAME        VARCHAR
REGION          VARCHAR
QUOTA           NUMBER
```

---

## API contract

Base URL: `http://localhost:4000/api`
All routes require: `Authorization: Bearer <jwt>`

### Auth
```
POST /auth/login          body: { email, password }      → { token, user }
GET  /auth/me                                            → { user }
```

### Dashboard
```
GET /dashboard/summary    query: ?period=7d|30d|90d      → {
                                                              revenue, orders,
                                                              avg_order_value,
                                                              fill_rate,
                                                              vs_prior: { revenue_pct, orders_pct, aov_pct, fill_rate_pct }
                                                            }
GET /dashboard/revenue-by-period  query: ?period=        → { weeks: [{ label, revenue }] }
GET /dashboard/by-region          query: ?period=        → { regions: [{ region, revenue, pct }] }
GET /dashboard/recent-orders      query: ?limit=20       → Order[]
```

### Orders
```
GET /orders               query: ?period=&region=&status=&rep_id=&page=&limit=   → { orders: Order[], total, page }
GET /orders/:id                                          → OrderDetail
```

### Reports
```
POST /reports/generate    body: { type, period, filters, format: 'pdf'|'csv' }   → { job_id }
GET  /reports/status/:job_id                             → { status, download_url? }
GET  /reports/history                                   → Report[]
POST /reports/schedule    body: { name, type, period, filters, cron, emails }    → ScheduledReport
GET  /reports/scheduled                                 → ScheduledReport[]
DELETE /reports/scheduled/:id                           → { ok }
```

### AI
```
GET  /ai/insight          query: ?period=               → { insight: string }
GET  /ai/forecast         query: ?weeks=4               → { forecast: [{ week, predicted_revenue, confidence }] }
POST /ai/ask              body: { question }            → { answer: string }
```

---

## Frontend routes

```
/                    → redirect to /dashboard
/login               → login page
/dashboard           → main dashboard (Overview, By region, By product, By rep tabs)
/orders              → order list with filters
/orders/:id          → order detail
/reports             → report builder + history
/reports/scheduled   → scheduled report management
/ai                  → AI insights + forecasting + chat
/settings            → user management, Snowflake connection status
```

---

## Folder structure

```
distroiq/
├── CONTEXT.md
├── agents/
│   ├── BACKEND_AGENT.md
│   ├── DATA_AGENT.md
│   ├── DASHBOARD_AGENT.md
│   ├── REPORTS_AGENT.md
│   ├── AI_AGENT.md
│   └── UI_AGENT.md
├── backend/
│   ├── src/
│   │   ├── index.js             ← Express entry, mounts all routers
│   │   ├── db/
│   │   │   └── snowflake.js     ← Connection + query helper
│   │   ├── middleware/
│   │   │   └── auth.js          ← JWT verification
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── dashboard.js
│   │   │   ├── orders.js
│   │   │   ├── reports.js
│   │   │   └── ai.js
│   │   ├── services/
│   │   │   ├── ai.js            ← Claude API calls
│   │   │   ├── pdf.js           ← Puppeteer PDF generation
│   │   │   └── scheduler.js     ← node-cron scheduled reports
│   │   └── cache.js             ← In-memory query cache
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── api/
│   │   │   └── client.js        ← axios instance with JWT interceptor
│   │   ├── store/
│   │   │   ├── useAuthStore.js
│   │   │   ├── useDashboardStore.js
│   │   │   ├── useOrderStore.js
│   │   │   └── useReportStore.js
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── OrdersPage.jsx
│   │   │   ├── OrderDetailPage.jsx
│   │   │   ├── ReportsPage.jsx
│   │   │   ├── AIPage.jsx
│   │   │   └── SettingsPage.jsx
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   ├── Topbar.jsx
│   │   │   │   └── AppShell.jsx
│   │   │   ├── dashboard/
│   │   │   │   ├── MetricCard.jsx
│   │   │   │   ├── RevenueChart.jsx
│   │   │   │   ├── RegionDonut.jsx
│   │   │   │   ├── OrdersTable.jsx
│   │   │   │   └── AIInsightCard.jsx
│   │   │   ├── reports/
│   │   │   │   ├── ReportBuilder.jsx
│   │   │   │   ├── ReportHistory.jsx
│   │   │   │   └── ScheduleForm.jsx
│   │   │   └── ai/
│   │   │       ├── ForecastChart.jsx
│   │   │       └── AskAI.jsx
│   │   └── theme/
│   │       └── index.js
│   ├── index.html
│   └── package.json
└── .env.example
```

---

## Agent responsibilities

| Agent | Owns | Must not touch |
|---|---|---|
| Backend | backend/src/routes/, db/, middleware/, cache.js | Frontend |
| Data | All Snowflake SQL queries, query cache logic | Frontend, Auth |
| Dashboard | DashboardPage, all dashboard components | Reports, AI pages |
| Reports | ReportsPage, pdf.js, scheduler.js, report components | Dashboard, AI |
| AI | AIPage, services/ai.js, ai route, forecast + insight | PDF, scheduler |
| UI | theme/, AppShell, Sidebar, Topbar, LoginPage, global styles | Data, API logic |

---

## Conventions

- All monetary values stored and returned as cents (integer) — format to dollars in frontend
- Dates always ISO 8601 strings
- All API errors: `{ error: "message" }` with correct HTTP status
- Query cache key format: `query:[route]:[params_hash]`
- PDF reports saved to `backend/reports/[job_id].pdf`
- JWT expiry: 8 hours (work day)
- Roles: admin (all access), analyst (no user management), viewer (read-only, no export)

---

## Environment variables

```
# Snowflake
SNOWFLAKE_ACCOUNT=
SNOWFLAKE_USER=
SNOWFLAKE_PASSWORD=
SNOWFLAKE_DATABASE=
SNOWFLAKE_WAREHOUSE=
SNOWFLAKE_SCHEMA=
SNOWFLAKE_ROLE=

# App
JWT_SECRET=
PORT=4000

# Anthropic
ANTHROPIC_API_KEY=

# Email (for scheduled reports)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=reports@distroiq.com
```
