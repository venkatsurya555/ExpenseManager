# ExpenseManager Architecture

## Overview

ExpenseManager uses a decoupled monorepo architecture with four main parts:
1. **User Web (`apps/user-web`)**: Public landing page and personal expense/budget dashboard.
2. **Admin Web (`apps/admin-web`)**: Separate SaaS administration console with strict role checks.
3. **Backend (`backend`)**: Centralized Express REST API enforcing Firebase Auth verification, RBAC, Zod validation, and business rules.
4. **Shared (`packages/shared`)**: Shared TypeScript types, constants, and Zod validation schemas reused across web, backend, and future React Native mobile apps.

## Security Boundaries

- Frontend apps only hold public Firebase web config keys.
- Private credentials (`MONGODB_URI`, Firebase Admin service account) remain strictly in `backend/.env`.
- Role checks (`USER` vs `ADMIN`) and resource ownership checks are always enforced server-side from MongoDB records tied to the verified Firebase UID.
