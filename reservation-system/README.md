# Restaurant Reservation Management System

A full-stack application for managing restaurant table reservations, with separate
customer and administrator experiences.

**Stack:** React (Vite) · Node.js / Express · MongoDB (Mongoose) · JWT authentication

---

## 1. Project Structure

```
reservation-system/
├── backend/     # Express REST API
└── frontend/    # React SPA (Vite)
```

---

## 2. Setup Instructions

### Prerequisites
- Node.js 18+
- A MongoDB connection string (local MongoDB or a free MongoDB Atlas cluster)

### Backend

```bash
cd backend
cp .env.example .env
# edit .env and fill in MONGO_URI and JWT_SECRET
npm install
npm run seed     # creates an admin account + starter tables
npm run dev       # starts the API on http://localhost:5000
```

Seeded admin login: **admin@restaurant.com / Admin@123**
(change this password after first login in a real deployment — it exists purely to give
the reviewer immediate admin access).

### Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_URL should point at the backend, e.g. http://localhost:5000/api
npm install
npm run dev        # starts the app on http://localhost:5173
```

Register a normal account through the UI to test the customer flow, or log in as the
seeded admin to test the admin flow.

### Production build (frontend)
```bash
npm run build
```
Outputs static files to `frontend/dist`, deployable to any static host (Vercel, Netlify, etc).

### Deployment
- **Backend**: deploy to Render/Railway (or similar). Set `MONGO_URI`, `JWT_SECRET`,
  `CLIENT_ORIGIN` (your deployed frontend URL) as environment variables.
- **Frontend**: deploy to Vercel/Netlify. Set `VITE_API_URL` to the deployed backend's
  `/api` URL.
- **Live URLs**: `<ADD DEPLOYED FRONTEND URL HERE>` / `<ADD DEPLOYED BACKEND URL HERE>`
- **GitHub repo**: `<ADD REPO LINK HERE>`

> Note: this deliverable was prepared as source code. Push it to a GitHub repository and
> deploy the two services before submission, then fill in the links above.

---

## 3. Assumptions

- Single restaurant, fixed set of tables, each with a defined seating capacity (seeded
  programmatically via `npm run seed`, also manageable by an admin through the UI).
- A fixed daily list of bookable time slots (`12:00, 13:00, 14:00, 18:00, 19:00, 20:00,
  21:00`) rather than arbitrary times — this keeps overlap-checking well-defined without
  needing a duration/turnaround-time model.
- Each reservation occupies exactly one table for exactly one time slot (no splitting a
  party across tables, no multi-slot bookings).
- New self-registered accounts are always `customer` role. Admin accounts are provisioned
  via the seed script (in a real production system they'd be created by an existing admin
  through a protected endpoint, not exposed to public registration).
- "Cancelling" a reservation is a soft delete (`status: cancelled`) rather than a hard
  delete, so history is preserved for the admin view.

---

## 4. Reservation & Availability Logic

This was treated as the central design problem of the assignment.

**Data model**: a `Reservation` links a `User`, a `Table`, a `date` (`YYYY-MM-DD` string),
and a `timeSlot` (one of the fixed slots above). A table is considered "booked" for a
given date+slot if a `Reservation` exists for that exact `(table, date, timeSlot)` combo
with `status: confirmed`.

**Conflict prevention — two layers:**
1. **Application-level check** (`reservationController.js`): before creating a
   reservation, the API looks for any existing confirmed reservation on the same table,
   date, and time slot. If one exists, it returns `409 Conflict` with a clear message.
2. **Database-level safety net**: a MongoDB partial unique index on
   `{ table, date, timeSlot }` (scoped to `status: confirmed`) guarantees no two confirmed
   reservations can ever exist for the same table/date/slot, even under a race condition
   where two requests land at nearly the same instant. If that index rejects an insert,
   the API catches the duplicate-key error and returns a friendly `409` instead of a raw
   500.

**Capacity validation**: every reservation is checked so that `table.capacity >= guests`.
If the customer doesn't pick a specific table, the system **auto-assigns** the smallest
available table that can still seat the party (`GET /api/reservations/availability` +
the auto-assign logic in `createReservation`), so large tables stay free for large
parties instead of being taken by a party of two.

**Availability endpoint**: `GET /api/reservations/availability?date=...&guests=...`
returns, for every time slot, the list of tables (matching the minimum capacity) that
are *not* already booked. The frontend uses this to disable fully-booked slots and to
populate the table dropdown, so a customer can't even attempt an invalid booking through
the UI — but the backend re-validates everything regardless, since the UI check alone is
not trustworthy.

**Invalid input handling**: date format, time slot enum, guest count, and past-date
bookings are all validated server-side with descriptive `400` errors, independent of
whatever the frontend does.

---

## 5. Role-Based Access (Customer vs Admin)

- **Authentication**: JWT issued at login/register, containing the user's id and role.
  The frontend stores it in `localStorage` and attaches it as a `Bearer` token on every
  request via an axios interceptor.
- **`protect` middleware**: verifies the JWT and loads the current user onto `req.user`
  for any protected route.
- **`requireRole(...roles)` middleware**: restricts a route to specific roles.
  - `/api/reservations` (create, view own) → `customer` only.
  - `/api/admin/*` (view all reservations, update/cancel any reservation, manage tables)
    → `admin` only, enforced with `router.use(protect, requireRole("admin"))` at the top
    of `adminRoutes.js`.
  - Cancelling a reservation (`DELETE /api/reservations/:id`) is available to both roles,
    but the controller explicitly checks that a customer can only cancel *their own*
    reservation (`reservation.user.toString() === req.user._id.toString()`), while an
    admin can cancel any.
- **Frontend enforcement**: `PrivateRoute` blocks navigation to role-specific pages
  (e.g. a customer can't reach `/admin`), and the Navbar renders different links/badges
  based on role. This is a UX convenience only — the actual authorization boundary is
  enforced entirely server-side, since client-side route guards can always be bypassed.
- Registration intentionally does not accept a `role` field from the request body, so a
  user cannot self-elevate to admin by tampering with the signup payload.

---

## 6. Known Limitations

- Time slots are a fixed list rather than arbitrary/continuous times, and there's no
  concept of reservation duration or table turnaround time between slots.
- No email/SMS confirmation, and no real-time updates (explicitly out of scope per the
  assignment).
- No password reset flow.
- Admin table management supports add/deactivate/edit but not hard delete (by design —
  preserves reservation history integrity).
- No pagination on the admin "all reservations" list; fine at demo scale, would need
  pagination/virtualization for a real restaurant with years of history.
- No automated test suite included given the 48-hour timeframe; validation was done via
  manual testing and (in this build) build/syntax verification of both apps.

## 7. Areas for Improvement With Additional Time

- Add integration tests (Jest + Supertest for the API, React Testing Library for the UI),
  especially around the concurrent-booking race condition.
- Add pagination/sorting/search to the admin reservations table.
- Support configurable reservation durations and slot lengths instead of a fixed list.
- Add an admin-only endpoint to promote a user to admin (instead of only via seed script).
- Add rate limiting and stronger input sanitization middleware (e.g. `express-validator`)
  for defense in depth beyond the current manual checks.
- Add optimistic UI locking/polling on the "new reservation" page so availability shown
  to the user doesn't go stale between page load and submit.
