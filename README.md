# ExpenseManager

A complete, full-stack **Personal Expense Tracking and Monthly Budget Management System** built step-by-step using a clean monorepo architecture.

## Project Structure

```text
ExpenseManager/
├── apps/
│   ├── user-web/          # Public landing page + User personal finance web app (Port 5173)
│   ├── admin-web/         # Separate SaaS Admin portal (Port 5174)
│   └── mobile/            # Reserved for Phase 12 (React Native + Expo)
├── backend/               # Centralized Node.js + Express + TypeScript REST API (Port 5000)
├── packages/
│   └── shared/            # Shared TypeScript types, constants, and Zod validation schemas
└── documentation/         # Architecture, API documentation, and Deployment guide
```

## Prerequisites

- **Node.js** v20+ (tested on Node v24)
- **npm** v10+
- **MongoDB Atlas** cluster (for persistent database storage)
- **Firebase** project with Email/Password Authentication enabled

## Quick Start (Local Development)

1. Install dependencies from the repository root:
   ```bash
   npm install
   ```
2. Build the shared package:
   ```bash
   npm run build:shared
   ```
3. Copy `.env.example` to `.env` inside `backend/`, `apps/user-web/`, and `apps/admin-web/` and fill in your MongoDB & Firebase credentials.
   *(If frontend Firebase keys are omitted locally, `user-web` and `admin-web` run in Demo Preview Mode so you can explore the UI immediately.)*
4. Seed default expense categories (once `MONGODB_URI` is configured):
   ```bash
   npm --workspace=backend run seed:categories
   ```
5. Run the applications:
   ```bash
   npm run dev:backend   # http://localhost:5000
   npm run dev:user      # http://localhost:5173
   npm run dev:admin     # http://localhost:5174
   ```
6. Run typechecks, tests, and production builds:
   ```bash
   npm run typecheck
   npm --workspace=backend run test
   npm run build
   ```

## Documentation

- [Architecture Overview](documentation/ARCHITECTURE.md)
- [REST API Documentation](documentation/API_DOCS.md)
- [Production Deployment Guide (Vercel, Render, Atlas, Firebase)](documentation/DEPLOYMENT.md)

## Development Phases

- [x] **Phase 1**: Requirements analysis and system architecture
- [x] **Phase 2**: Project folder creation and development environment setup
- [x] **Phase 3**: User website frontend
- [x] **Phase 4**: Admin website frontend
- [x] **Phase 5**: Backend REST APIs
- [x] **Phase 6**: MongoDB Atlas integration
- [x] **Phase 7**: Firebase Auth & RBAC
- [x] **Phase 8**: Frontend–Backend integration
- [x] **Phase 9**: Analytics, notifications & reports
- [x] **Phase 10**: Testing, security checks & bug fixing
- [x] **Phase 11**: Deployment configuration & guide
- [ ] **Phase 12**: React Native + Expo mobile apps
