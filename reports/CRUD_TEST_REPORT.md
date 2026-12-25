# CRUD and Runtime Test Report

**Executed:** 2026-12-25
**Project:** Menu Explorer

## Runtime checks

| Component | Result | Evidence |
| --- | --- | --- |
| Frontend TypeScript build (`npm run build`) | PASS | `tsc` completed with exit code 0 |
| Frontend server | PASS | `http://127.0.0.1:5500/` returned HTTP 200 |
| FastAPI backend | PASS | `http://127.0.0.1:8000/openapi.json` returned HTTP 200 |
| Workspace diagnostics | PASS | No errors reported for `src/app.ts` or `backend/main.py` |

Port 8080 was already occupied, so the frontend was served on port 5500, which
is allowed by the backend CORS configuration.

## Frontend CRUD workflow

The browser test exercised the running UI against FastAPI. Meal search returned
a controlled test fixture so the CRUD checks did not depend on TheMealDB
search availability; the app's category list loaded successfully.

| Operation | Result | API evidence | UI result |
| --- | --- | --- | --- |
| Create | PASS | `POST /menu` — 201 | Meal saved successfully |
| Duplicate create | PASS | `POST /menu` — 409 | Meal is already on the menu |
| Update | PASS | `PUT /menu/{meal_id}` — 200 | Meal updated successfully |
| Delete | PASS | `DELETE /menu/{meal_id}` — 200 | Meal removed successfully |
| Cleanup / preservation | PASS | Test record count 0; seeded ID `101` remains | Test meal removed from menu |

No uncaught browser page errors occurred. The HTTP 409 in the browser console
was the expected duplicate-record response.

## Backend API checks

All checks were performed against the running backend. **10/10 passed.**

| Test | Expected | Actual | Result |
| --- | --- | --- | --- |
| GET menu with seeded data | HTTP 200; ID `101` present | HTTP 200; ID `101` present | PASS |
| POST create | HTTP 201; created ID returned | HTTP 201; ID matched | PASS |
| GET created item | HTTP 200; exactly one match | HTTP 200; one match | PASS |
| POST duplicate | HTTP 409 | HTTP 409 | PASS |
| PUT mismatched path/body IDs | HTTP 400 | HTTP 400 | PASS |
| PUT update | HTTP 200; updated fields returned | HTTP 200; updated name returned | PASS |
| PUT missing item | HTTP 404 | HTTP 404 | PASS |
| DELETE item | HTTP 200 | HTTP 200 | PASS |
| DELETE missing item | HTTP 404 | HTTP 404 | PASS |
| GET after deletion | Test ID absent; seed remains | Test ID absent; seed remains | PASS |

The first ad-hoc API harness run had false-negative GET assertions from its
PowerShell array-filter expression. The assertions were corrected and the full
API check was rerun; the final results above are from that successful run.

## Current local URLs

- Frontend: <http://127.0.0.1:5500/>
- Backend API docs: <http://127.0.0.1:8000/docs>
- Saved menu endpoint: <http://127.0.0.1:8000/menu>
