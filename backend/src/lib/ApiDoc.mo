/// The Markdown guide to the backend API that `getApiDoc` returns. It is plain
/// API documentation; keep it in sync with `backend.did` and the README.
module {
  public let markdown : Text = "# Mom's Recipes backend API

Mom's Recipes is a recipe collection. It holds hard-coded placeholder and seed recipes, followed by the recipes users added. A recipe id is a slug such as `apple-cake`. `markdown` holds the full recipe text. The interface is in the canister's `candid:service` metadata; this guide adds the behaviour.

## Conventions

- Methods marked **query** are read-only and can be called anonymously. They change nothing and have no daily limit.
- Methods marked **update** need a signed-in (non-anonymous) principal and **change state**, except `importRecipeFromUrl`, which saves nothing but makes a paid HTTPS outcall (see below).
- Most update methods return `variant { ok; err: text }`. `err` holds a readable message. A failed call changes nothing.
- Time values (`replacedAt`, `createdAt`, `newestRecipeAt`) are nanoseconds since 1970-01-01 UTC.
- `prepMinutes` and `cookMinutes` are whole minutes, 0 to 1440. `difficulty` is `easy`, `medium` or `hard`.
- `Photo` is `{ contentType: text; data: blob }`. `contentType` is `image/jpeg`, `image/png` or `image/webp`; `data` is not empty and at most 1 MiB (1,048,576 bytes).
- `RecipeSummary` is `{ id; title; description; servings; tags; hasPhoto }`. `Recipe` is `{ id; title; markdown; servings; tags; prepMinutes; cookMinutes; difficulty; author }`. `author` is null for placeholder and seed recipes and for recipes added before authors were stored.
- `NewRecipe` is `{ name; description; servings; ingredients; steps; tags; prepMinutes; cookMinutes; difficulty; photo }`. Input is trimmed. `name` is required, up to 100 characters. `description` is optional, up to 500. `servings` is at least 1. `ingredients` and `steps` each need at least one non-blank line; up to 100 lines of up to 300 characters, blank lines are dropped. `tags` is optional: at most 10 tags of up to 30 characters, lowercased, duplicates dropped. `prepMinutes`, `cookMinutes`, `difficulty` and `photo` are optional (null means not given).

## Read-only queries (anonymous callers allowed)

- `listRecipes() -> vec RecipeSummary`: all recipes, placeholder and seed recipes first, then added recipes in the order they were added.
- `getRecipe(id)` -> `opt Recipe`: null for an unknown id.
- `searchRecipes(searchText)` -> `vec RecipeSummary`: matches title and ingredient lines, best first (whole word in title, part of word in title, whole word in ingredient, part of word in ingredient; ties keep `listRecipes` order). Case and simple plurals are ignored. Blank or over 100 characters returns [].
- `matchIngredients(have: vec text)` -> `vec IngredientMatch`: recipes using at least one of the ingredients, as `{ recipe; matched; missing }` with ingredient lines as written. Best first: most matched, then fewest missing, then `listRecipes` order. Blank entries and entries over 100 characters are ignored; at most 50 entries are used.
- `getStats()` -> `RecipeStats`: `totalRecipes`, `userRecipes`, `topTags` (up to 10, by count then tag), `topFavourites` (up to 10, by count then `listRecipes` order) and `newestRecipeAt` (null if no added recipe has a recorded time).
- `getRecipePhoto(id)` -> `opt Photo`: null if the recipe has no photo or does not exist.
- `listRecipeVersions(id)` -> `vec RecipeVersionSummary` (`{ version; replacedAt; title }`): previous versions, newest first. [] for unknown ids, placeholder and seed recipes, and recipes never edited. At most 20 versions are kept per recipe; the oldest is dropped first.
- `getRecipeVersion(id, n)` -> `opt RecipeVersion` (`{ version; replacedAt; recipe }`): null if the id or number is unknown or the version was dropped.
- `listNotes(recipeId)` -> `vec Note` (`{ id; recipeId; author; text; createdAt }`): newest first. [] for unknown recipes or no notes.
- `canEditRecipe(id)` -> `bool`: true only if the caller is signed in and is the `author` of this user-added recipe. Anonymous callers always get false.
- `listFavourites()` -> `vec RecipeSummary`: the caller's favourites in `listRecipes` order. Returns [] for anonymous callers.
- `getApiDoc()` -> `text`: this guide.

## Update calls (sign-in required, change state)

Anonymous callers get `err`.

- `addRecipe(input: NewRecipe)` -> `ok: text` (the new id, a slug of the name; `-2`, `-3` is added if taken). The caller becomes the recipe's `author`.
- `updateRecipe(id, input: NewRecipe)`: only the recipe's `author` may call it. Replaces the recipe in place; the id, author and list position stay. A `photo` replaces the stored photo; a null `photo` keeps it. The previous recipe is kept as a new version.
- `deleteRecipe(id)`: only the recipe's `author` may call it. **Irreversible:** it removes the recipe, its photo and all its versions. Notes on the recipe stay.
- `addFavourite(recipeId)`: adds to the caller's favourites. Unknown recipe returns `err`. Already a favourite is `ok`.
- `removeFavourite(recipeId)`: removes from the caller's favourites. Not a favourite is `ok`.
- `addNote(recipeId, text)` -> `ok: nat` (the note id): the text is trimmed, 1 to 500 characters. The caller becomes the note's author.
- `deleteNote(noteId: nat)`: only the note's author may call it. **Irreversible:** the note is removed for good.

Placeholder and seed recipes, and recipes added before authors were stored, can never be updated or deleted.

## Outcall: importRecipeFromUrl

`importRecipeFromUrl(url: text)` -> `variant { ok: NewRecipe; err: text }` needs a signed-in caller. It makes one HTTPS outcall to the page and **the canister pays the cycles for it, not the caller**. It saves nothing: it returns a draft read from the page's schema.org Recipe data, which you review and pass to `addRecipe`. Only `https://` URLs of up to 8192 bytes are accepted. Pages over 2 MB, non-2xx answers (redirects are not followed) and pages without recipe data return `err`. `prepMinutes`, `cookMinutes`, `difficulty` and `photo` in the draft are null.

`transformRecipePage` is internal, the transform function of that outcall. Do not call it.

## Daily write limits

Each signed-in principal has a daily limit on these update methods. The day is the UTC day; counts reset at 00:00 UTC. Every call by a signed-in caller counts, including calls that fail for another reason. A call refused by the limit does not count; it returns `err` and changes nothing.

| Method | Limit per day |
| --- | --- |
| `addRecipe` | 20 |
| `updateRecipe` | 100 |
| `deleteRecipe` | 50 |
| `addFavourite` and `removeFavourite` (shared count) | 200 |
| `addNote` | 20 notes a day; deleting a note does not free a slot |

Queries have no limit. Callers pay no fees to use this API.
";
}
