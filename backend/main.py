import json

from pathlib import Path
from threading import Lock

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel


app = FastAPI(title="Menu Explorer API")


# CORS Configuration

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"]
)


# JSON Storage

FILE_PATH = (
    Path(__file__).resolve().parent
    / "saved_menu.json"
)

file_lock = Lock()


# Pydantic Model

class SavedMeal(BaseModel):

    meal_id: str
    name: str
    category: str
    area: str
    thumbnail: str
    ingredients: list[str]


# Read saved meals

def read_menu():

    if not FILE_PATH.exists():
        return []

    with open(
        FILE_PATH,
        "r",
        encoding="utf-8"
    ) as file:

        return json.load(file)


# Write saved meals

def write_menu(meals):

    temp_path = FILE_PATH.with_suffix(".tmp")

    with open(
        temp_path,
        "w",
        encoding="utf-8"
    ) as file:

        json.dump(
            meals,
            file,
            indent=4,
            ensure_ascii=False
        )

    temp_path.replace(FILE_PATH)


# GET API

@app.get(
    "/menu",
    response_model=list[SavedMeal]
)
def get_menu():

    with file_lock:

        return read_menu()


# POST API

@app.post(
    "/menu",
    status_code=201,
    response_model=SavedMeal
)
def create_meal(meal: SavedMeal):

    with file_lock:

        meals = read_menu()

        for existing_meal in meals:

            if existing_meal["meal_id"] == meal.meal_id:

                raise HTTPException(
                    status_code=409,
                    detail="Meal already exists"
                )

        new_meal = meal.model_dump()

        meals.append(new_meal)

        write_menu(meals)

        return new_meal


# PUT API

@app.put(
    "/menu/{meal_id}",
    response_model=SavedMeal
)
def update_meal(meal_id: str, meal: SavedMeal):

    if meal.meal_id != meal_id:

        raise HTTPException(
            status_code=400,
            detail="Meal ID cannot be changed"
        )

    with file_lock:

        meals = read_menu()

        for index, existing_meal in enumerate(meals):

            if existing_meal["meal_id"] == meal_id:

                updated_meal = meal.model_dump()

                meals[index] = updated_meal

                write_menu(meals)

                return updated_meal

        raise HTTPException(
            status_code=404,
            detail="Meal not found"
        )


# DELETE API - Optional Stretch

@app.delete("/menu/{meal_id}")
def delete_meal(meal_id: str):

    with file_lock:

        meals = read_menu()

        updated_meals = [
            meal for meal in meals
            if meal["meal_id"] != meal_id
        ]

        if len(updated_meals) == len(meals):

            raise HTTPException(
                status_code=404,
                detail="Meal not found"
            )

        write_menu(updated_meals)

        return {
            "message": "Meal deleted successfully"
        }