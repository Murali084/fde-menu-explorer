# Menu Explorer

## Python setup

Run these commands from the `menu_explorer` project directory. If your terminal
starts in the parent folder (`D:\FDE_Menu_Explorer`), enter the project first:


## Objective

Search recipes using TheMealDB API and save
selected dishes using a FastAPI backend.

## Technologies

- HTML
- CSS
- TypeScript
- Fetch API
- FastAPI
- Pydantic
- JSON storage

## Installation

npm install

python -m venv .venv

Activate the virtual environment.

python -m pip install -r requirements.txt

## Build

npm run build

## Start Frontend

python -m http.server 8080

Open http://localhost:8080

## Start Backend

cd backend

python -m uvicorn main:app --reload

Swagger:
http://127.0.0.1:8000/docs

## Features

- Search meals
- Category filtering
- Meal details
- Saved menu CRUD: list, add, edit, and remove meals
- Duplicate handling
- Responsive UI
- Saved menu persistence

## Verification

See the [Week 3 homework validation report](reports/WEEK3_HOMEWORK_VALIDATION.md)
for the full checklist results and the [CRUD test report](reports/CRUD_TEST_REPORT.md)
for the focused API results.

## Screenshot

![Menu Explorer](reports/screenshots/menu-explorer.png)