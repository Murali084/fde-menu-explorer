Question 1: Why does {"meals": null} need special handling?
The API returns null instead of an empty array when no dishes match the search. Calling .map() directly on null causes a runtime error. Our code uses the nullish coalescing operator to convert null into an empty array.
(data.meals ?? []).map(toMeal);


Question 2: What is the difference between ApiMeal and Meal?
ApiMeal represents the original API response, including fields such as strIngredient1 and strMeasure1. Meal represents the cleaned application data with meaningful property names and an ingredients array. Keeping both separates external data from internal application logic.
Question 3: Why does the browser need CORS?
The frontend runs on port 8080 and the backend runs on port 8000, making them different origins. The browser requires the backend to permit cross-origin requests. We configure this using CORSMiddleware in main.py.
Question 4: What is event delegation?
Event delegation uses one event listener on a parent element to handle events from its child elements. In this project, one listener on #results handles all Save and Details buttons. It avoids attaching separate listeners to dynamically created cards.
Question 5: What decision was made for category results?
The category endpoint returns limited meal information, so we initially leave missing fields empty. Complete information is retrieved only when the user clicks Details or Save. This reduces API requests but introduces an additional request when detailed information is needed.
Question 6: Explain one bug you encountered and fixed.
One bug I fixed was that saved meals could be created and deleted, but not edited, so CRUD was incomplete. I added a PUT /menu/{meal_id} endpoint and an Edit dialog in the UI, then verified updates worked without changing the existing saved menu entry.