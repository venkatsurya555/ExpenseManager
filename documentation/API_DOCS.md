# ExpenseManager REST API Documentation

Base URL (local): `http://localhost:5000/api`

All private routes require `Authorization: Bearer <FIREBASE_ID_TOKEN>`.

## Standard Response Format

### Success
```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description",
    "details": {}
  }
}
```

## Implemented Route Groups

### Health
- `GET /api/health` — Public health check.

### Auth (`/api/auth`)
- `POST /api/auth/register` — Verifies token, initializes user profile (always `USER` role).
- `POST /api/auth/verify` — Verifies token & account `ACTIVE` status, returns user profile.

### Users (`/api/users`)
- `GET /api/users/me` — Get authenticated user's profile.
- `PATCH /api/users/me` — Update name, preferredCurrency, monthlyReminderEnabled.

### Expenses (`/api/expenses`)
- `POST /api/expenses` — Create expense and evaluate monthly budget alerts.
- `GET /api/expenses` — Paginated list with `?page=&limit=&search=&categoryId=&paymentMethod=&startDate=&endDate=`.
- `GET /api/expenses/:id` — Get single expense (owner only).
- `PATCH /api/expenses/:id` — Update expense (owner only).
- `DELETE /api/expenses/:id` — Delete expense (owner only).

### Budgets (`/api/budgets`)
- `POST /api/budgets` — Create or update monthly budget & category limits.
- `GET /api/budgets/current` — Get current month budget, spent, remaining, utilization %.
- `GET /api/budgets/history` — Paginated historical budgets with actual spend.
- `PATCH /api/budgets/:id` — Update existing budget (owner only).

### Categories (`/api/categories`)
- `GET /api/categories` — List active global + user's custom categories.
- `POST /api/categories` — Create user custom category.
- `PATCH /api/categories/:id` — Update user custom category.
- `DELETE /api/categories/:id` — Soft-deactivate user custom category.

### Analytics & Reports (`/api/analytics`)
- `GET /api/analytics/dashboard` — Monthly KPIs, daily chart, category breakdown, recent transactions.
- `GET /api/analytics/trends` — Weekly breakdown & previous month comparison.
- `GET /api/analytics/report?month=&year=&format=json|csv` — Structured report or downloadable CSV.

### Notifications & Feedback
- `GET /api/notifications` — User alerts + global announcements + unread count.
- `PATCH /api/notifications/:id/read` — Mark notification read.
- `POST /api/feedback` — Submit feedback, bug report, or support request.
- `GET /api/feedback/my` — List current user's submitted tickets.

### Admin (`/api/admin` — Requires `ADMIN` role)
- `GET /api/admin/overview` — User stats, aggregated totals, recent registrations & audit logs.
- `GET /api/admin/users` | `GET /api/admin/users/:id` | `PATCH /api/admin/users/:id/status`
- `GET /api/admin/analytics?currency=INR` — Privacy-safe aggregated platform analytics.
- `GET /api/admin/categories` | `POST /api/admin/categories` | `PATCH /api/admin/categories/:id`
- `GET /api/admin/notifications` | `POST /api/admin/notifications`
- `GET /api/admin/feedback` | `PATCH /api/admin/feedback/:id`
- `GET /api/admin/activity-logs`
- `GET /api/admin/settings` | `PATCH /api/admin/settings`
