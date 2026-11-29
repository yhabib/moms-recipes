# Mom's Recipes user guide

Mom's Recipes is a website for keeping and cooking mom's recipes. You can browse and search the recipes, scale them to the number of people you are cooking for, and add your own.

## Browse and search

- The home page (`#/`) shows every recipe as a card under "All recipes". Click a card to open the recipe.
- The sidebar has a "Recipes" list with the same recipes by name. Click a name to open it. On a phone or tablet, open the sidebar with the menu button.
- Type in the "Search by name or ingredient" box above that list. The list changes to the matching recipes. Search looks at recipe names and ingredient lines, ignores upper and lower case, and treats simple plurals alike (egg and eggs). Whole-word matches in a name come first, then part-of-word matches in a name, then matches in ingredients. Steps and descriptions are not searched.
- Press Escape in the box to clear it.
- Click "Surprise me" in the sidebar to open a random recipe other than the one you are on.

## Filter by tag

- If any recipe has tags, the sidebar shows a "Tags" section with one button per tag, in alphabetical order.
- Click a tag to show only the recipes with that tag in the sidebar list. Click it again to clear the filter.
- The filter works together with search: with a search and a tag both set, the list shows only the search results that also have the tag.
- The filter changes the sidebar list only. The cards on the home page always show all recipes.
- A recipe's own tags are shown on its page as labels. Those labels are not buttons.

## What can I cook?

- Click "What can I cook?" in the sidebar.
- Type the ingredients you have in the "Ingredients you have" box, one per line or separated by commas, then click "Find recipes".
- The results list every recipe that uses at least one of your ingredients. Plurals are treated alike, so "tomato" finds "tomatoes". The recipes you almost have come first: most matching ingredients first, then fewest missing ones.
- Each result shows the recipe name (a link to the recipe), "You have 3 of 7 ingredients", and either "You have everything!" or the list of what is missing.
- If nothing matches, you are asked to add more ingredients or check the spelling.

## Servings and units

- On a recipe page, use the − and + buttons next to the number of servings. The ingredient amounts change to match, from 1 to 99 servings.
- The "Metric" and "US" buttons switch the units of the ingredient amounts. Amounts in units the app does not know stay as they are.
- Your unit choice is remembered in this browser, so the next recipe you open uses it too. It is stored in the browser, not on your account.

## Cook mode

- Click "Start cooking" on a recipe. A full-screen view shows one step at a time in large text, with "Step 1 of N" at the top. It uses the servings and units you have chosen.
- Click "Next" and "Back" to move between steps. On the last step the button says "Done" and closes cook mode.
- Keyboard: the right and down arrow keys go to the next step, the left and up arrow keys go back, and Escape leaves cook mode.
- Click "Exit cook mode" to leave at any time. Focus returns to the "Start cooking" button.
- The ingredients appear in a checklist beside the step. Tick them off as you go; "Uncheck all" clears the ticks. The ticks are not saved.
- Cook mode keeps the screen awake where the browser supports it. If it does not, the page says "Your browser cannot keep the screen awake."

## Shopping list

- On a recipe page, click "Add to shopping list". The recipe's ingredients are added, scaled to the servings shown. Click it again to replace that recipe's entry with the current servings.
- Open the list from "Shopping list" in the sidebar (`#/shopping-list`). Each recipe has its own group with a link back to the recipe and a count such as "2 of 5 ticked off".
- Tick an item to cross it off; tick it again to undo.
- Items cannot be removed one by one. "Clear list" empties the whole list after you confirm.
- The list is stored in this browser only, so it does not follow you to another device or another browser. It works without signing in.

## Favourites

- Favourites need sign-in. Signed out, the heart on a recipe is disabled and its label says "Sign in to save favourites".
- Signed in, click the heart on a recipe page to add it to your favourites, and click it again to remove it ("Add to favourites" / "Remove from favourites").
- Your favourites are listed in the "Favourites" section of the sidebar, which only appears when you are signed in.
- Favourites are saved on the backend under your Internet Identity, so they follow you to any device you sign in on.

## Sign in

- Click "Sign in" in the sidebar to sign in with Internet Identity. When you are signed in, a shortened version of your user ID and a "Sign out" button appear instead.
- Without signing in you can browse, search, filter by tag, use "What can I cook?", change servings and units, use cook mode, and keep a shopping list. You can also copy a link to a recipe ("Copy link") and print it ("Print").
- Signing in is needed for favourites, adding a recipe, editing a recipe and deleting a recipe.

## Add a recipe

- Click "Add a recipe" in the sidebar (`#/recipes/new`). If you are signed out, the page asks you to sign in first.
- Fill in the form:
  - Name (required) and a short description.
  - Tags: optional, separated by commas, up to 10 tags of up to 30 characters each.
  - Servings (a whole number of at least 1), and optional prep time and cook time in minutes, and difficulty (Easy, Medium or Hard).
  - Photo: optional. Drag a photo in or choose one. It is resized in your browser to at most 1200 px and a preview is shown. Use "Remove photo" to take it out again.
  - Ingredients (required) and Steps (required), one per line.
- Click "Save recipe". Fields with problems are marked with a message. When the recipe is saved, you are taken to its page and it appears in the recipe lists. Click "Cancel" to leave without saving.

## Edit and delete a recipe

- Only the person who added a recipe sees "Edit" and "Delete" on it. Other people, and signed-out visitors, do not see them. Opening an edit page that belongs to someone else shows a message instead of the form.
- "Edit" opens the "Edit recipe" form (`#/recipes/<id>/edit`) with the current values filled in. Change what you like and click "Save changes", or "Cancel". A new photo replaces the current one; if you choose none, the current photo stays.
- "Delete" asks first: `Delete "<name>"? This can't be undone.` Click "Delete recipe" to confirm, or "Cancel" (or press Escape) to keep the recipe. A deleted recipe is removed and you return to the home page.
- The built-in recipes that come with the app cannot be edited or deleted by anyone.
