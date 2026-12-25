
// ======================================================
// WEEK 3 HOMEWORK - MENU EXPLORER
// ======================================================

// PART 1: API CONFIGURATION

const API_URL =
    "https://www.themealdb.com/api/json/v1/1";

const BACKEND_URL =
    "http://127.0.0.1:8000";


// ======================================================
// PART 2: TYPESCRIPT INTERFACES
// ======================================================

// Raw response from TheMealDB API

interface ApiMeal {

    idMeal: string;
    strMeal: string;
    strCategory?: string | null;
    strArea?: string | null;
    strMealThumb: string;
    strInstructions?: string | null;

    [key: string]: string | null | undefined;
}


// Clean meal object used by frontend

interface Meal {

    id: string;
    name: string;
    category: string;
    area: string;
    thumbnail: string;
    instructions: string;
    ingredients: string[];
}


// Meal API response

interface MealsResponse {

    meals: ApiMeal[] | null;
}


// Category interfaces

interface Category {

    strCategory: string;
}

interface CategoryResponse {

    meals: Category[] | null;
}


// FastAPI request and response model

interface SavedMeal {

    meal_id: string;
    name: string;
    category: string;
    area: string;
    thumbnail: string;
    ingredients: string[];
}


// ======================================================
// PART 3: HTML ELEMENT REFERENCES
// ======================================================

function getElement<T extends HTMLElement>(
    id: string
): T {

    const element = document.getElementById(id);

    if (!element) {

        throw new Error(`Element not found: ${id}`);
    }

    return element as T;
}


const searchForm =
    getElement<HTMLFormElement>("search-form");

const searchInput =
    getElement<HTMLInputElement>("search-input");

const categorySelect =
    getElement<HTMLSelectElement>("category-select");

const results =
    getElement<HTMLDivElement>("results");

const statusLine =
    getElement<HTMLParagraphElement>("status");

const menuStatus =
    getElement<HTMLParagraphElement>("menu-status");

const myMenu =
    getElement<HTMLDivElement>("my-menu");

const detailsDialog =
    getElement<HTMLDialogElement>("details-dialog");

const mealDetails =
    getElement<HTMLDivElement>("meal-details");

const editDialog =
    getElement<HTMLDialogElement>("edit-dialog");

const editForm =
    getElement<HTMLFormElement>("edit-form");

const editName =
    getElement<HTMLInputElement>("edit-name");

const editCategory =
    getElement<HTMLInputElement>("edit-category");

const editArea =
    getElement<HTMLInputElement>("edit-area");

const cancelEdit =
    getElement<HTMLButtonElement>("cancel-edit");


// Application state

let currentMeals: Meal[] = [];

let savedMeals: SavedMeal[] = [];

let editingMealId: string | null = null;

let requestVersion = 0;

let menuVersion = 0;

const pendingSaves = new Set<string>();


// ======================================================
// PART 4: CONVERT RAW API DATA INTO CLEAN MEAL DATA
// ======================================================

function toMeal(raw: ApiMeal): Meal {

    const ingredients: string[] = [];

    // API contains 20 ingredient and measure slots

    for (let i = 1; i <= 20; i++) {

        const ingredient =
            raw[`strIngredient${i}`]?.trim();

        const measure =
            raw[`strMeasure${i}`]?.trim();

        // Skip null, empty and whitespace ingredients

        if (ingredient) {

            const item =
                `${measure ?? ""} ${ingredient}`.trim();

            ingredients.push(item);
        }
    }

    return {

        id: raw.idMeal,

        name: raw.strMeal,

        category: raw.strCategory?.trim() || "",

        area: raw.strArea?.trim() || "",

        thumbnail: raw.strMealThumb,

        instructions:
            raw.strInstructions?.trim() || "",

        ingredients: ingredients
    };
}


// ======================================================
// PART 5: STATUS MESSAGE FUNCTIONS
// ======================================================

function setStatus(message: string): void {

    statusLine.textContent = message;
}


function setMenuStatus(message: string): void {

    menuStatus.textContent = message;
}


// ======================================================
// PART 6: SEARCH MEALS - GET API
// ======================================================

async function searchMeals(
    term: string
): Promise<Meal[]> {

    const url =
        `${API_URL}/search.php?s=${encodeURIComponent(term)}`;

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error("Meal search failed");
    }

    const data: MealsResponse =
        await response.json();

    // Handle meals: null

    return (data.meals ?? []).map(toMeal);
}


// ======================================================
// PART 7: LOAD CATEGORIES - GET API
// ======================================================

async function loadCategories(): Promise<void> {

    const response = await fetch(
        `${API_URL}/list.php?c=list`
    );

    if (!response.ok) {

        throw new Error("Unable to load categories");
    }

    const data: CategoryResponse =
        await response.json();

    // Clear existing dropdown options

    categorySelect.replaceChildren();

    const defaultOption =
        document.createElement("option");

    defaultOption.value = "";

    defaultOption.textContent =
        "Select Category";

    categorySelect.appendChild(defaultOption);

    // Populate categories dynamically

    for (const category of data.meals ?? []) {

        const option =
            document.createElement("option");

        option.value = category.strCategory;

        option.textContent =
            category.strCategory;

        categorySelect.appendChild(option);
    }
}


// ======================================================
// PART 8: FILTER MEALS BY CATEGORY - GET API
// ======================================================

async function mealsByCategory(
    category: string
): Promise<Meal[]> {

    const url =
        `${API_URL}/filter.php?c=${encodeURIComponent(category)}`;

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error("Category search failed");
    }

    const data: MealsResponse =
        await response.json();

    // Category API returns limited meal information

    return (data.meals ?? []).map(raw => {

        const meal = toMeal(raw);

        meal.category = category;

        return meal;
    });
}


// ======================================================
// PART 9: GET COMPLETE MEAL DETAILS
// ======================================================

async function getMealDetails(
    id: string
): Promise<Meal> {

    const url =
        `${API_URL}/lookup.php?i=${encodeURIComponent(id)}`;

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error("Unable to load meal details");
    }

    const data: MealsResponse =
        await response.json();

    const rawMeal = data.meals?.[0];

    if (!rawMeal) {

        throw new Error("Meal not found");
    }

    return toMeal(rawMeal);
}


// Retrieve complete details only when required

async function ensureMealDetails(
    meal: Meal
): Promise<Meal> {

    if (
        meal.instructions &&
        meal.ingredients.length > 0
    ) {

        return meal;
    }

    return getMealDetails(meal.id);
}


// ======================================================
// PART 10: RENDER MEAL CARDS
// ======================================================

function renderMeals(meals: Meal[]): void {

    // Remove previous search results

    results.replaceChildren();

    currentMeals = meals;

    // Handle empty results

    if (meals.length === 0) {

        setStatus("No meals found");

        return;
    }

    // Create one card for every meal

    for (const meal of meals) {

        const card =
            document.createElement("article");

        card.className = "meal-card";


        // Meal image

        const image =
            document.createElement("img");

        image.src = meal.thumbnail;

        image.alt = meal.name;

        image.loading = "lazy";


        // Card content

        const content =
            document.createElement("div");

        content.className = "card-content";


        // Meal name

        const title =
            document.createElement("h3");

        title.textContent = meal.name;


        // Meal category

        const category =
            document.createElement("p");

        category.textContent =
            `Category: ${meal.category || "Unknown"}`;


        // Meal area

        const area =
            document.createElement("p");

        area.textContent =
            `Area: ${meal.area || "View details"}`;


        // Button container

        const buttons =
            document.createElement("div");

        buttons.className = "card-buttons";


        // Details button

        const detailsButton =
            document.createElement("button");

        detailsButton.textContent = "Details";

        detailsButton.dataset.action = "details";

        detailsButton.dataset.id = meal.id;


        // Save button

        const saveButton =
            document.createElement("button");

        saveButton.textContent = "Save";

        saveButton.dataset.action = "save";

        saveButton.dataset.id = meal.id;


        // Append buttons

        buttons.append(
            detailsButton,
            saveButton
        );


        // Append card content

        content.append(
            title,
            category,
            area,
            buttons
        );


        // Append image and content

        card.append(
            image,
            content
        );


        // Add card to results container

        results.appendChild(card);
    }

    setStatus(`${meals.length} meals found`);
}


// ======================================================
// PART 11: DISPLAY MEAL DETAILS
// ======================================================

async function showMealDetails(
    meal: Meal
): Promise<void> {

    mealDetails.replaceChildren();

    mealDetails.textContent =
        "Loading details...";

    if (!detailsDialog.open) {

        detailsDialog.showModal();
    }

    try {

        const fullMeal =
            await ensureMealDetails(meal);

        mealDetails.replaceChildren();


        // Meal title

        const title =
            document.createElement("h2");

        title.textContent = fullMeal.name;


        // Category and area

        const information =
            document.createElement("p");

        information.textContent =
            `${fullMeal.category} | ${fullMeal.area}`;


        // Ingredients heading

        const ingredientTitle =
            document.createElement("h3");

        ingredientTitle.textContent =
            "Ingredients";


        // Ingredient list

        const ingredientList =
            document.createElement("ul");

        for (const ingredient of fullMeal.ingredients) {

            const item =
                document.createElement("li");

            item.textContent = ingredient;

            ingredientList.appendChild(item);
        }


        // Instructions heading

        const instructionTitle =
            document.createElement("h3");

        instructionTitle.textContent =
            "Cooking Instructions";


        // Instructions

        const instructions =
            document.createElement("p");

        instructions.textContent =
            fullMeal.instructions ||
            "Instructions unavailable";


        // Display complete details

        mealDetails.append(
            title,
            information,
            ingredientTitle,
            ingredientList,
            instructionTitle,
            instructions
        );

    } catch {

        mealDetails.textContent =
            "Unable to load meal details. Please try again.";
    }
}


// ======================================================
// PART 12: RENDER SAVED MENU
// ======================================================

function renderSavedMenu(): void {

    myMenu.replaceChildren();

    if (savedMeals.length === 0) {

        myMenu.textContent = "No saved meals";

        return;
    }

    for (const meal of savedMeals) {

        const item =
            document.createElement("div");

        item.className = "saved-meal";


        // Meal name

        const title =
            document.createElement("strong");

        title.textContent = meal.name;


        // Category and area

        const category =
            document.createElement("p");

        category.textContent =
            `${meal.category} | ${meal.area}`;

        const editButton =
            document.createElement("button");

        editButton.textContent = "Edit";

        editButton.dataset.id = meal.meal_id;

        editButton.dataset.action = "edit";


        // Remove button - Optional stretch

        const removeButton =
            document.createElement("button");

        removeButton.textContent = "Remove";

        removeButton.dataset.id = meal.meal_id;

        removeButton.dataset.action = "remove";


        // Append saved meal elements

        item.append(
            title,
            category,
            editButton,
            removeButton
        );

        myMenu.appendChild(item);
    }
}


// ======================================================
// PART 13: GET SAVED MEALS FROM FASTAPI
// ======================================================

async function loadSavedMenu(): Promise<void> {

    const version = ++menuVersion;

    let response: Response;

    setMenuStatus("Loading saved meals...");

    try {

        response = await fetch(
            `${BACKEND_URL}/menu`
        );

    } catch {

        if (version === menuVersion) {

            setMenuStatus(
                "Menu server is not reachable"
            );
        }

        return;
    }

    try {

        if (!response.ok) {

            throw new Error("Unable to retrieve menu");
        }

        const data: SavedMeal[] =
            await response.json();

        if (version !== menuVersion) {

            return;
        }

        savedMeals = data;

        renderSavedMenu();

        setMenuStatus(
            `${savedMeals.length} saved meals`
        );

    } catch {

        if (version === menuVersion) {

            setMenuStatus(
                "Unable to retrieve saved meals"
            );
        }
    }
}


// ======================================================
// PART 14: SAVE MEAL - POST API
// ======================================================

async function saveToMenu(
    meal: Meal
): Promise<void> {

    // Prevent simultaneous duplicate requests

    if (pendingSaves.has(meal.id)) {

        return;
    }

    pendingSaves.add(meal.id);

    setMenuStatus("Saving meal...");

    try {

        let fullMeal: Meal;

        try {

            fullMeal =
                await ensureMealDetails(meal);

        } catch {

            setMenuStatus(
                "Unable to retrieve meal details"
            );

            return;
        }


        // Prepare request body for FastAPI

        const payload: SavedMeal = {

            meal_id: fullMeal.id,

            name: fullMeal.name,

            category: fullMeal.category,

            area: fullMeal.area,

            thumbnail: fullMeal.thumbnail,

            ingredients: fullMeal.ingredients
        };


        let response: Response;

        try {

            response = await fetch(
                `${BACKEND_URL}/menu`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify(payload)
                }
            );

        } catch {

            setMenuStatus(
                "Menu server is not reachable"
            );

            return;
        }


        // HTTP 201 - Created

        if (response.status === 201) {

            const savedMeal: SavedMeal =
                await response.json();

            savedMeals = savedMeals.filter(
                item => item.meal_id !== savedMeal.meal_id
            );

            savedMeals.push(savedMeal);

            // Refresh from backend to keep menu synchronized

            await loadSavedMenu();

            setMenuStatus(
                "Meal saved successfully"
            );
        }


        // HTTP 409 - Duplicate record

        else if (response.status === 409) {

            setMenuStatus(
                "Meal is already on the menu"
            );
        }


        // Other HTTP errors

        else {

            setMenuStatus(
                `Unable to save meal (${response.status})`
            );
        }

    } catch {

        setMenuStatus(
            "Unable to process the save response"
        );

    } finally {

        pendingSaves.delete(meal.id);
    }
}


// ======================================================
// PART 15: REMOVE SAVED MEAL - DELETE API
// OPTIONAL STRETCH ACTIVITY
// ======================================================

async function removeMeal(
    id: string
): Promise<void> {

    let response: Response;

    try {

        response = await fetch(
            `${BACKEND_URL}/menu/${encodeURIComponent(id)}`,
            {

                method: "DELETE"
            }
        );

    } catch {

        setMenuStatus(
            "Menu server is not reachable"
        );

        return;
    }

    if (!response.ok) {

        setMenuStatus(
            `Unable to remove meal (${response.status})`
        );

        return;
    }

    savedMeals = savedMeals.filter(
        meal => meal.meal_id !== id
    );

    await loadSavedMenu();

    setMenuStatus(
        "Meal removed successfully"
    );
}


// ======================================================
// PART 16: COMMON SEARCH FUNCTION
// ======================================================

async function runMealQuery(
    query: () => Promise<Meal[]>
): Promise<void> {

    const version = ++requestVersion;

    results.replaceChildren();

    currentMeals = [];

    setStatus("Loading...");

    try {

        const meals = await query();

        // Ignore outdated API responses

        if (version !== requestVersion) {

            return;
        }

        renderMeals(meals);

    } catch {

        if (version !== requestVersion) {

            return;
        }

        setStatus(
            "Unable to retrieve meals. Please try again."
        );
    }
}


// ======================================================
// PART 17: SEARCH FORM EVENT LISTENER
// HANDLES SEARCH BUTTON AND ENTER KEY
// ======================================================

searchForm.addEventListener(
    "submit",
    async (event) => {

        // Prevent browser page reload

        event.preventDefault();

        const term = searchInput.value.trim();

        // Validate empty input

        if (!term) {

            requestVersion++;

            currentMeals = [];

            results.replaceChildren();

            setStatus(
                "Please enter a meal name"
            );

            return;
        }

        // Reset category dropdown

        categorySelect.value = "";

        // Search meals

        await runMealQuery(
            () => searchMeals(term)
        );
    }
);


// ======================================================
// PART 18: CATEGORY CHANGE EVENT LISTENER
// ======================================================

categorySelect.addEventListener(
    "change",
    async () => {

        const category =
            categorySelect.value;

        if (!category) {

            requestVersion++;

            currentMeals = [];

            results.replaceChildren();

            setStatus(
                "Search or select a category"
            );

            return;
        }

        // Clear search input

        searchInput.value = "";

        // Filter meals

        await runMealQuery(
            () => mealsByCategory(category)
        );
    }
);


// ======================================================
// PART 19: EVENT DELEGATION
// SINGLE LISTENER FOR SAVE AND DETAILS BUTTONS
// ======================================================

results.addEventListener(
    "click",
    async (event) => {

        const target = event.target;

        if (!(target instanceof Element)) {

            return;
        }

        const button =
            target.closest<HTMLButtonElement>(
                "button[data-action][data-id]"
            );

        if (!button || !results.contains(button)) {

            return;
        }

        const action = button.dataset.action;

        const mealId = button.dataset.id;


        // Find selected meal

        const meal = currentMeals.find(
            item => item.id === mealId
        );

        if (!meal) {

            return;
        }


        // Details button

        if (action === "details") {

            await showMealDetails(meal);
        }


        // Save button

        else if (action === "save") {

            button.disabled = true;

            try {

                await saveToMenu(meal);

            } finally {

                button.disabled = false;
            }
        }
    }
);


// ======================================================
// PART 20: REMOVE BUTTON EVENT DELEGATION
// OPTIONAL STRETCH ACTIVITY
// ======================================================

myMenu.addEventListener(
    "click",
    async (event) => {

        const target = event.target;

        if (!(target instanceof Element)) {

            return;
        }

        const button =
            target.closest<HTMLButtonElement>(
                "button[data-action][data-id]"
            );

        if (!button || !myMenu.contains(button)) {

            return;
        }

        const id = button.dataset.id;

        if (!id) {

            return;
        }

        if (button.dataset.action === "edit") {

            const meal = savedMeals.find(
                item => item.meal_id === id
            );

            if (!meal) {

                return;
            }

            editingMealId = meal.meal_id;

            editName.value = meal.name;

            editCategory.value = meal.category;

            editArea.value = meal.area;

            editDialog.showModal();

            return;
        }

        if (button.dataset.action !== "remove") {

            return;
        }

        button.disabled = true;

        try {

            await removeMeal(id);

        } finally {

            button.disabled = false;
        }
    }
);

editForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();

        if (!editingMealId) {

            return;
        }

        const meal = savedMeals.find(
            item => item.meal_id === editingMealId
        );

        if (!meal) {

            setMenuStatus("Meal is no longer on the menu");

            editDialog.close();

            return;
        }

        const updatedMeal: SavedMeal = {
            ...meal,
            name: editName.value.trim(),
            category: editCategory.value.trim(),
            area: editArea.value.trim()
        };

        const submitButton =
            editForm.querySelector<HTMLButtonElement>(
                "button[type='submit']"
            );

        if (submitButton) {

            submitButton.disabled = true;
        }

        setMenuStatus("Updating meal...");

        try {

            const response = await fetch(
                `${BACKEND_URL}/menu/${encodeURIComponent(editingMealId)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(updatedMeal)
                }
            );

            if (!response.ok) {

                setMenuStatus(
                    `Unable to update meal (${response.status})`
                );

                return;
            }

            await loadSavedMenu();

            setMenuStatus("Meal updated successfully");

            editDialog.close();

            editingMealId = null;

        } catch {

            setMenuStatus("Menu server is not reachable");

        } finally {

            if (submitButton) {

                submitButton.disabled = false;
            }
        }
    }
);

cancelEdit.addEventListener(
    "click",
    () => {

        editDialog.close();

        editingMealId = null;
    }
);


// ======================================================
// PART 21: SAMPLE JSON VALIDATION
// ======================================================

async function testToMeal(): Promise<void> {

    const response = await fetch(
        "./data/sample_search_response.json"
    );

    if (!response.ok) {

        throw new Error("Sample data unavailable");
    }

    const data: MealsResponse =
        await response.json();

    const meals =
        (data.meals ?? []).map(toMeal);

    console.log("Converted sample meals:", meals);

    console.assert(

        meals[0]?.ingredients.length === 3,

        "Expected exactly three ingredients"
    );
}


// ======================================================
// PART 22: INITIALIZE APPLICATION
// ======================================================

async function initializeApp(): Promise<void> {

    try {

        await loadCategories();

    } catch {

        setStatus(
            "Unable to load categories"
        );
    }
}


// ======================================================
// PART 23: DOM CONTENT LOADED EVENT
// ======================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        // Load categories from TheMealDB

        void initializeApp();


        // Load saved meals from FastAPI

        void loadSavedMenu();


        // Uncomment temporarily to test sample JSON

        // testToMeal().catch(console.error);
    }
);

// ======================================================
// END OF APPLICATION
// ======================================================
