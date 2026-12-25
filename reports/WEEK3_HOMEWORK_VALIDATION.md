# Week 3 Menu Explorer Validation Report

**Executed:** 2026-12-25
**Scope:** Requirements in `Week3_Homework_Menu_Explorer.md` and the matching
homework document.

## Summary

- TypeScript build: **PASS**
- Browser/UI checks: **19/19 PASS**
- FastAPI checks: **10/10 PASS**
- Live TheMealDB endpoint checks: **4/4 PASS**
- Source, responsive layout, and submission-file checks: **PASS**
- Test data cleanup: **PASS**; only the original saved meal remains

The browser exercised the real frontend against the running FastAPI service.
Controlled TheMealDB-shaped responses were used in browser tests to make
empty, error, and ingredient edge cases repeatable. The corresponding public
TheMealDB endpoints were also checked live over HTTP.

## Build and runtime

| Check | Result | Observed |
| --- | --- | --- |
| `npm run build` | PASS | TypeScript compiler exited 0 |
| Strict TypeScript configuration | PASS | `strict: true` |
| TypeScript `any` usage | PASS | No `any` token in `src/app.ts` |
| Editor diagnostics | PASS | No errors in `src/app.ts` or `backend/main.py` |
| Frontend server | PASS | `http://127.0.0.1:5500/` returned HTTP 200 |
| FastAPI server | PASS | `http://127.0.0.1:8000/openapi.json` returned HTTP 200 |

Port 8080 was already occupied in this environment, so the frontend was served
on port 5500. The backend CORS configuration permits this origin.

## Browser/UI and end-to-end checks

| Test | Result | Evidence |
| --- | --- | --- |
| Search renders recipe cards | PASS | One result rendered with name, category, area, image alt text, Details, and Save |
| Search submit by Enter | PASS | Enter submitted the form and rendered one result |
| URL encoding | PASS | `chicken & rice` sent as `s=chicken%20%26%20rice` |
| Blank/whitespace search | PASS | Previous cards cleared; `Please enter a meal name` shown |
| No-result response | PASS | `meals: null` rendered `No meals found`, with no runtime exception |
| Category dropdown and filtering | PASS | Dropdown populated and selecting Chicken rendered a result |
| Category-list network error | PASS | `Unable to load categories` shown |
| Details view | PASS | Ingredients and instructions displayed; whitespace and null ingredient slots skipped, leaving exactly 3 ingredients |
| Loading state | PASS | `Loading...` visible while the search response was held pending |
| Search network error | PASS | Readable retry message shown |
| Create and request body | PASS | `POST /menu`, `Content-Type: application/json`; all six `SavedMeal` fields present |
| Duplicate save | PASS | HTTP 409 produced `Meal is already on the menu` |
| Persistence | PASS | Created meal remained listed after a browser refresh (`GET /menu`) |
| Saved-menu GET network error | PASS | `Menu server is not reachable` shown |
| Update | PASS | UI edit sent `PUT`; updated meal appeared in the menu |
| Backend network error | PASS | Aborted POST showed `Menu server is not reachable` |
| Delete | PASS | UI remove sent `DELETE`; test meal disappeared |
| Cleanup and baseline preservation | PASS | Test records removed; seeded meal ID `101` remained |
| Phone layout | PASS | At 375px viewport, document width was 360px; no horizontal overflow |

The browser screenshot linked from the README is saved at
`reports/screenshots/menu-explorer.png`.

## Live TheMealDB checks

| Endpoint | Result | Observed |
| --- | --- | --- |
| `search.php?s=chicken` | PASS | HTTP 200, 25 meals |
| `search.php?s=zzzz` | PASS | HTTP 200, no matching meals (`meals` null/empty) |
| `list.php?c=list` | PASS | HTTP 200, 14 categories |
| `filter.php?c=Chicken` | PASS | HTTP 200, 81 meals |

## FastAPI CRUD and validation checks

All requests below were sent to the running backend. **10/10 passed.**

| Test | Expected | Observed | Result |
| --- | --- | --- | --- |
| `GET /menu` | HTTP 200; seeded ID `101` present | HTTP 200; ID `101` present | PASS |
| `POST /menu` create | HTTP 201; created ID returned | HTTP 201; ID matched | PASS |
| `GET /menu` after create | Exactly one matching item | HTTP 200; one match | PASS |
| Duplicate `POST /menu` | HTTP 409 | HTTP 409 | PASS |
| `PUT` with mismatched path/body ID | HTTP 400 | HTTP 400 | PASS |
| `PUT` update | HTTP 200; updated data returned | HTTP 200; updated name returned | PASS |
| `PUT` missing item | HTTP 404 | HTTP 404 | PASS |
| `DELETE` existing item | HTTP 200 | HTTP 200 | PASS |
| `DELETE` missing item | HTTP 404 | HTTP 404 | PASS |
| `GET /menu` after deletion | Temporary ID absent; seed remains | HTTP 200; temporary ID absent; seed present | PASS |

## Submission checklist

| Requirement | Result |
| --- | --- |
| `index.html` has semantic form, labelled search/category controls, results, menu, and details dialog | PASS |
| CSS has variables, card/grid styling, hover/focus states, and a phone breakpoint | PASS |
| One delegated listener on `#results` handles Details and Save | PASS |
| `ANSWERS.md` contains responses to all six questions, including category-field trade-off | PASS |
| `.gitignore` lists `node_modules/` and `dist/` | PASS |
| README run instructions and results screenshot | PASS |
| Test screenshot exists at the documented path | PASS |

There is no separate automated test runner in the project; these checks used
the configured TypeScript build, browser interactions, and HTTP requests
against the running services.
