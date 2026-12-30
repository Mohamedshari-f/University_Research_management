# University Research and Thesis Management System (URTMS)

An enterprise-grade full-stack platform built with **React, Vite, Tailwind CSS, Node.js, Express, and MongoDB** to digitize and govern the entire university graduate research lifecycle—from proposal submission and peer review to supervision, thesis examination, defense scheduling, and institutional reporting.

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, React Hook Form, Recharts, Lucide React, React Hot Toast, jsPDF + jspdf-autotable, SheetJS (`xlsx`).
- **Backend**: Node.js, Express.js, MongoDB + Mongoose ODM, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, Express Rate Limit, CORS, Morgan, Express Validator, Dotenv.

## Project Structure

```text
university-research-management/
├── backend/
│   ├── config/         # Environment & MongoDB connection
│   ├── controllers/    # Route handlers for all 13 modules
│   ├── middleware/     # JWT auth, RBAC, Multer upload, error handler
│   ├── models/         # 20 Mongoose schemas with indexes & validation
│   ├── routes/         # Modular Express routers
│   ├── services/       # Notification & audit logging services
│   ├── tests/          # Integration test suite
│   ├── utils/          # Seed script, pagination, ApiError, asyncHandler
│   └── server.js       # Express entry point
├── frontend/
│   └── src/
│       ├── components/ # Reusable UI design system (DataTable, Modal, StatCard, etc.)
│       ├── context/    # AuthContext
│       ├── layouts/    # Responsive DashboardLayout with grouped sidebar
│       ├── pages/      # All 16 role-aware application pages
│       ├── routes/     # ProtectedRoute with RBAC
│       └── services/   # Axios instance with JWT interceptors
└── docs/
    ├── ARCHITECTURE.md # System architecture, RBAC matrix, 20-collection schema
    └── API.md          # REST API reference
```

## Installation & Setup

### 1. Prerequisites
- Node.js v18+
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 2. Backend Configuration
```bash
cd university-research-management/backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

### 3. Frontend Configuration
```bash
cd university-research-management/frontend
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Demo Accounts (Password: `Password@123`)

| Role | Email |
| :--- | :--- |
| System Administrator | `admin@university.edu` |
| Research Coordinator | `coordinator@university.edu` |
| Research Supervisor | `supervisor@university.edu` |
| Graduate Student | `student@university.edu` |
| Reviewer / Examiner | `examiner@university.edu` |

## Running Automated Integration Tests

With MongoDB running and the database seeded:
```bash
cd university-research-management/backend
npm test
```
