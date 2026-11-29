# moms-recipes

An Internet Computer app to keep track of mom's recipes.

- [`backend/`](./backend/): Motoko canister. Recipes are stored as Markdown. It serves a few hard-coded placeholder recipes from [`src/lib/PlaceholderRecipes.mo`](./backend/src/lib/PlaceholderRecipes.mo) and 12 hard-coded seed recipes from [`src/lib/SeedRecipes.mo`](./backend/src/lib/SeedRecipes.mo), followed by recipes added through `addRecipe`, which are kept in persistent actor state and survive upgrades. The author of a recipe can update or delete it with `updateRecipe` and `deleteRecipe`. `importRecipeFromUrl` reads a draft recipe from a web page with an HTTPS outcall.
- [`frontend/`](./frontend/): React + Vite app served from an asset canister. It lists the recipes and renders the selected one with `react-markdown`.

See the [user guide](./docs/guide.md) for how to use the app.

## Backend API

See [`backend/backend.did`](./backend/backend.did):

```candid
listRecipes : () -> (vec RecipeSummary) query;     // { id; title; description; servings; tags : vec text; hasPhoto : bool }
getRecipe   : (id : text) -> (opt Recipe) query;   // { id; title; markdown; servings; tags : vec text; prepMinutes : opt nat; cookMinutes : opt nat; difficulty : opt Difficulty; author : opt principal }
getRecipePhoto : (id : text) -> (opt Photo) query; // Photo = { contentType : text; data : blob }
searchRecipes : (searchText : text) -> (vec RecipeSummary) query;
matchIngredients : (have : vec text) -> (vec IngredientMatch) query;   // IngredientMatch = { recipe : RecipeSummary; matched : vec text; missing : vec text }
addRecipe   : (NewRecipe) -> (variant { ok : text; err : text });
              // NewRecipe = { name; description; servings : nat; ingredients : vec text; steps : vec text; tags : opt vec text;
              //             prepMinutes : opt nat; cookMinutes : opt nat; difficulty : opt Difficulty; photo : opt Photo }
              // Difficulty = variant { easy; medium; hard }
addFavourite    : (recipeId : text) -> (variant { ok; err : text });
removeFavourite : (recipeId : text) -> (variant { ok; err : text });
listFavourites  : () -> (vec RecipeSummary) query;
getStats : () -> (RecipeStats) query;   // RecipeStats = { totalRecipes : nat; userRecipes : nat; topTags : vec TagCount; topFavourites : vec FavouriteCount; newestRecipeAt : opt int }
                                        // TagCount = { tag : text; count : nat }; FavouriteCount = { id : text; title : text; count : nat }
addNote    : (recipeId : text, text : text) -> (variant { ok : nat; err : text });
listNotes  : (recipeId : text) -> (vec Note) query;   // Note = { id : nat; recipeId; author : principal; text; createdAt : int }
deleteNote : (noteId : nat) -> (variant { ok; err : text });
canEditRecipe : (id : text) -> (bool) query;
getApiDoc : () -> (text) query;   // public; returns a Markdown guide to this API for AI agents
updateRecipe : (id : text, NewRecipe) -> (variant { ok; err : text });
deleteRecipe : (id : text) -> (variant { ok; err : text });
listRecipeVersions : (id : text) -> (vec RecipeVersionSummary) query;   // { version : nat; replacedAt : int; title }
getRecipeVersion : (id : text, n : nat) -> (opt RecipeVersion) query;   // { version : nat; replacedAt : int; recipe : Recipe }
importRecipeFromUrl : (url : text) -> (variant { ok : NewRecipe; err : text });   // update call (HTTPS outcall); returns a draft, saves nothing
transformRecipePage : (record { response : HttpRequestResult; context : blob }) -> (HttpRequestResult) query;
              // HttpRequestResult = { status : nat; headers : vec HttpHeader; body : blob }; HttpHeader = { name : text; value : text }
```

`addRecipe` trims the input and checks it: `name` is required (up to 100 characters), `description` is optional (up to 500), `servings` must be at least 1, and `ingredients` and `steps` each need at least one non-blank line (up to 100 lines of up to 300 characters; blank lines are dropped). On success it returns the new recipe's id, a slug of the name (`"Mom's Pancakes"` becomes `mom-s-pancakes`, `-2`, `-3`, ... is added if the id is taken). Otherwise it returns `#err` with a short message. The stored `markdown` is built from the fields in the same shape as the placeholder recipes.

`tags` are short labels such as `"soup"` or `"vegetarian"` and are optional: the field can be left out or be an empty list (it is `opt` so that callers built before tags existed keep working). Each tag is trimmed and lowercased; blank tags and duplicates are dropped, keeping the first occurrence and its order (`opt vec { " Soup "; "soup"; "Quick" }` is stored as `vec { "soup"; "quick" }`). After cleaning there can be at most 10 tags of up to 30 characters each, otherwise `addRecipe` returns `#err`. Tags are returned by `getRecipe` but are not part of the Markdown. Recipes added before tags existed have `tags = vec {}`.

`prepMinutes`, `cookMinutes` and `difficulty` are optional too, for the same reason: each can be left out or be `null`, which means "not given". `prepMinutes` and `cookMinutes` are whole minutes from 0 to 1440 (24 hours); 0 is allowed, for example for a salad with no cooking, and a larger value makes `addRecipe` return `#err`. `difficulty` is one of `easy`, `medium` or `hard`. All three are returned by `getRecipe` but are not part of the Markdown. Recipes added before these fields existed have `null` for all three.

`photo` is optional too: one image per recipe, which can be left out or be `null` (callers built before photos existed keep working). `contentType` must be `"image/jpeg"`, `"image/png"` or `"image/webp"`, and `data` (the file bytes) must not be empty and can be at most 1 MiB (1,048,576 bytes); otherwise `addRecipe` returns `#err` and stores nothing. The backend does not resize or inspect the image; the frontend is expected to scale photos down (to at most 1200 px) before upload. Photos are stored apart from the recipes: `listRecipes` and `searchRecipes` only report `hasPhoto`, and `getRecipePhoto` returns the photo itself, or `null` when the recipe has none or does not exist. Placeholder and seed recipes have no photo.

`addRecipe` requires a signed-in caller: for the anonymous principal it returns `#err("Sign in to add a recipe")` before checking the input, and stores nothing. Otherwise the caller's principal is stored as the recipe's `author` and returned by `getRecipe`. Placeholder and seed recipes, and recipes added before authors were stored, have `author = null`.

`canEditRecipe` tells the caller whether they may edit a recipe (the frontend uses it to decide whether to show Edit and Delete). It returns `true` only if the caller is not anonymous and is the stored `author` of that user-added recipe. Placeholder and seed recipes, recipes added before authors were stored, and unknown ids return `false`, so an anonymous call always returns `false`.

`updateRecipe` and `deleteRecipe` may only be called by the recipe's author, with the same check as `canEditRecipe`. For anyone else they change nothing and return `#err`: `"Recipe not found"` for an unknown id, and `"Only the recipe's author can change it"` otherwise (placeholder and seed recipes and recipes added before authors were stored can never be changed, and an anonymous call always fails).

`updateRecipe` takes the same `NewRecipe` as `addRecipe` and checks it the same way; on invalid input it returns the same `#err` message and changes nothing. On success it replaces the recipe in place: `title`, `markdown`, `servings`, `tags`, `prepMinutes`, `cookMinutes` and `difficulty` are rebuilt from the input, while the id, the `author` and the recipe's position in `listRecipes` stay the same. The id does not change when the name changes, so links to the recipe keep working. A `photo` in the input replaces the stored one; leaving it out (or `null`) keeps the current photo.

`deleteRecipe` removes the recipe and its photo; the other recipes keep their order.

Each successful `updateRecipe` keeps the recipe as it was before (without its photo) as a new version. Versions are numbered 1, 2, 3, ... per recipe and keep their number; at most 20 are kept per recipe and the oldest is dropped first, so its number then returns `null`. `replacedAt` is the time of that update in nanoseconds since 1970 (`Time.now()`). `listRecipeVersions` returns the versions newest first and `[]` for recipes without versions (placeholder and seed recipes never have any); `getRecipeVersion` returns `null` for unknown ids or numbers. `deleteRecipe` drops the versions too. Anyone can call both, like `getRecipe`. Versions are kept in persistent state and survive upgrades.

`searchRecipes` returns the recipes whose title or ingredient lines (the `- ` bullets under `## Ingredients`) match the search text, best match first; steps and description are not searched. Case and surrounding whitespace are ignored. A text matches as a whole-word match when the query's words (runs of letters and digits) appear as consecutive words of the text, where two words are equal if they are the same after removing a simple plural ending (`eggs`/`egg`, `tomatoes`/`tomato`, `berries`/`berry`; the same rule as `matchIngredients`), so `eggs` matches `1 egg` and `olive oil` matches `2 tbsp olive oil`. Otherwise it matches as a part-of-word match if the trimmed query is a substring of the text, so `tom` matches `4 ripe tomatoes`. A recipe gets its best rank: 1. whole-word match in the title, 2. part-of-word match in the title, 3. whole-word match in an ingredient line, 4. part-of-word match in an ingredient line. Results are sorted by rank, and recipes with the same rank keep the `listRecipes` order. A blank search text, or one longer than 100 characters, returns an empty list.

`matchIngredients` takes the ingredients the user has (already split into a list by the caller) and ranks recipes by how many of their ingredient lines are covered. Each entry is trimmed; blank entries and entries longer than 100 characters are ignored, and only the first 50 remaining entries are used. If none remain, the result is an empty list. A recipe's ingredient lines are the same `- ` bullets under `## Ingredients` that `searchRecipes` looks at. A line counts as had when at least one entry matches it. Matching ignores case and simple plurals: the entry and the line are split into words (runs of letters and digits, lowercased), and the entry matches when its words appear as consecutive words of the line, where two words are equal if they are the same after removing a plural ending (`eggs`/`egg`, `tomatoes`/`tomato`, `berries`/`berry`, `peaches`/`peach`, `olives`/`olive`). So `Egg` matches `2 eggs`, `olive oil` matches `2 tbsp olive oil` (but not `100 g kalamata olives`), and `tomatoes` matches `4 ripe tomatoes, cut into wedges`. The result has one entry for every placeholder, seed and added recipe with at least one matched line: `recipe` is the same summary `listRecipes` returns, `matched` holds the ingredient lines the user has and `missing` the ones they do not, both exactly as written in the recipe and in recipe order, so together they are all of the recipe's ingredient lines. Results are sorted best match first: most matched lines, then fewest missing lines, then `listRecipes` order.

`addFavourite`, `removeFavourite` and `listFavourites` keep a list of favourite recipes for each caller, identified by `msg.caller` (the principal the frontend gets from Internet Identity). The list is stored in the canister and survives upgrades. An anonymous caller gets `#err("Sign in to save favourites.")` from `addFavourite` and `removeFavourite`, and `vec {}` from `listFavourites`. `addFavourite` returns `#err("Recipe not found.")` for an id that is not a placeholder, seed or added recipe; adding a recipe that is already a favourite, or removing one that is not, returns `#ok` and changes nothing. `listFavourites` returns the caller's favourites as `RecipeSummary` values in the same order as `listRecipes`, skipping ids of recipes that no longer exist.

Writes have a daily limit per signed-in principal (`msg.caller`). The day is the UTC day: the counts reset at 00:00 UTC. Anonymous callers are not counted; they already get the sign-in errors described above. Every call by a signed-in caller counts, also one that fails for another reason (invalid input, unknown recipe, not the author). A call refused by the limit does not count. A call over the limit returns `#err` with the text from the table and changes nothing. Queries have no limit. The counts are kept in the canister (`writeLimits` in `main.mo`, logic in `backend/src/lib/Limits.mo`) and survive upgrades. `backend/src/lib/Limits.mo` also holds the numbers, so changing a limit means changing that file.

| Method | Limit per day | Error text |
| --- | --- | --- |
| `addRecipe` | 20 | `Daily limit reached: you can add 20 recipes per day. Try again after 00:00 UTC.` |
| `updateRecipe` | 100 | `Daily limit reached: you can update recipes 100 times per day. Try again after 00:00 UTC.` |
| `deleteRecipe` | 50 | `Daily limit reached: you can delete 50 recipes per day. Try again after 00:00 UTC.` |
| `addFavourite` and `removeFavourite` (one shared count) | 200 | `Daily limit reached: you can change your favourites 200 times per day. Try again after 00:00 UTC.` |
| Note write methods (the backend has none yet) | 200 | `Daily limit reached: you can change your notes 200 times per day. Try again after 00:00 UTC.` |

`getStats` is a public query (anonymous callers included) with statistics about the catalog. `totalRecipes` is the number of placeholder, seed and added recipes, the same as the length of `listRecipes`; `userRecipes` is the number of recipes added through `addRecipe` that still exist. `topTags` counts, for each tag, the recipes that have it (a tag listed twice on one recipe counts once; tags are compared as stored), sorted by count descending and then by tag ascending, at most 10 entries. `topFavourites` counts, for each existing recipe, the users who have it in their favourites, sorted by count descending and then in `listRecipes` order, at most 10 entries; recipes with no favourites and favourites of deleted recipes are skipped. `newestRecipeAt` is the time the newest still existing added recipe was added, in nanoseconds since 1970-01-01 UTC. It is `null` until a recipe is added after this version, because older recipes have no recorded add time.

`addNote`, `listNotes` and `deleteNote` let signed-in users attach short notes (a tip, a change they made) to a recipe. `addNote` stores the trimmed text with the caller as `author` and returns the note's id; ids start at 0, grow by 1 for every note ever added and are never reused. It checks, in this order, and stores nothing on error: an anonymous caller gets `#err("Sign in to add a note.")`; an id that is not a placeholder, seed or added recipe gets `#err("Recipe not found.")`; a note that is empty after trimming gets `#err("Note is empty.")` and one over 500 characters after trimming (Unicode characters, not bytes) gets `#err("Note is longer than 500 characters.")`; and a caller who already added 20 notes during the current UTC day gets `#err("You can add at most 20 notes a day.")`. The limit counts notes added that day, so deleting a note does not free a slot; it resets when the UTC day changes. `listNotes` is a public query that works for anonymous callers and returns a recipe's notes newest first; unknown recipes and recipes without notes return `vec {}`. `createdAt` is the time the note was added, in nanoseconds since 1970-01-01 UTC. `deleteNote` returns `#err("Sign in to delete a note.")` for an anonymous caller, `#err("Note not found.")` for an unknown or already deleted id, and `#err("Only the author can delete this note.")` for anyone but the author; otherwise it removes the note and returns `#ok`. Notes are stored in the canister and survive upgrades; deleting a recipe does not delete its notes.

`importRecipeFromUrl` needs a signed-in caller (the anonymous principal gets `#err("Sign in to import a recipe")`) and accepts only `https://` URLs of up to 8192 bytes; other input returns `#err` before anything is fetched. It fetches the page with one replicated HTTPS outcall, paid with cycles from the canister, and returns `#err` for pages over 2 MB (2,000,000 bytes, headers included), non-2xx statuses (redirects are not followed, so a 3xx fails too) and fetch errors. It reads the first schema.org `Recipe` in the page's `application/ld+json` scripts and returns a `NewRecipe` draft: `name`, `description`, `ingredients` and `steps` come from the page, `servings` is the first whole number of `recipeYield` (1 if there is none), `tags` come from the recipe's category, cuisine and keywords, and every text is cut to `addRecipe`'s limits. `prepMinutes`, `cookMinutes`, `difficulty` and `photo` are `null`. Nothing is stored: the caller reviews the draft and passes it to `addRecipe`. A page without recipe data returns `#err("No recipe data found on this page")`. `transformRecipePage` is the outcall's transform function: it parses the page on each replica so they all agree; callers do not need it.

Code layout follows the multi-file Motoko convention: `types.mo` (types), `lib/` (domain logic and data), `mixins/` (public API), `main.mo` (composition only). The logic behind the public queries (search, ingredient ranking, favourites and author checks) is in `lib/Catalog.mo` and is unit-tested; the mixin only reads actor state and calls it.

## Prerequisites

- [icp-cli](https://cli.internetcomputer.org/)
- [Node.js](https://nodejs.org/) and npm
- [mops](https://cli.mops.one/) (`npm i -g ic-mops`), then `mops toolchain init`
- `envsubst` (GNU gettext, e.g. `apt install gettext-base` or `brew install gettext`). `icp deploy` of the frontend needs it to generate the discovery manifest, see [AI agent discovery](#ai-agent-discovery-icp-mcp).

## Run it locally

```bash
icp network start -d
icp deploy
```

Open the frontend URL printed by `icp deploy` (e.g. `http://frontend.local.localhost:8000/`).

Call the backend directly:

```bash
icp canister call backend listRecipes '()'
icp canister call backend getRecipe '("apple-cake")'
icp canister call backend searchRecipes '("lentil")'
icp canister call backend getApiDoc '()'
icp canister call backend addRecipe '(record { name = "Pancakes"; description = "Quick breakfast"; servings = 4; ingredients = vec { "2 eggs"; "1 cup flour" }; steps = vec { "Mix"; "Fry" }; tags = opt vec { "breakfast" }; prepMinutes = opt 5; cookMinutes = opt 10; difficulty = opt variant { easy } })'
icp canister call backend addRecipe '(record { name = "Toast"; description = ""; servings = 1; ingredients = vec { "1 slice bread" }; steps = vec { "Toast" }; photo = opt record { contentType = "image/jpeg"; data = blob "\ff\d8\ff" } })'
icp canister call backend getRecipePhoto '("toast")'
icp canister call backend updateRecipe '("pancakes", record { name = "Fluffy pancakes"; description = "Quick breakfast"; servings = 6; ingredients = vec { "3 eggs"; "1.5 cups flour" }; steps = vec { "Mix"; "Fry" }; tags = opt vec { "breakfast" } })'
icp canister call backend listRecipeVersions '("pancakes")'
icp canister call backend getRecipeVersion '("pancakes", 1)'
icp canister call backend deleteRecipe '("toast")'
icp canister call backend importRecipeFromUrl '("https://example.com/some-recipe")' --identity alice
```

`addRecipe` needs a non-anonymous identity, and icp-cli calls with your current one. If `icp identity default` prints `anonymous`, create and select one first (`icp identity new dev && icp identity default dev`), or add `--identity <name>` to the call; with the anonymous identity it returns `#err("Sign in to add a recipe")`. `updateRecipe` and `deleteRecipe` only work with the identity that added the recipe; `updateRecipe` keeps the id `pancakes` even though the name changes.

`importRecipeFromUrl` needs a signed-in identity and network access: outcalls work on mainnet, and on a local network they reach the internet only if outcalls are enabled there.

`tags`, `prepMinutes`, `cookMinutes`, `difficulty` and `photo` can all be left out; the first `addRecipe` call above stores a recipe without a photo, and the second one sets `photo` but leaves the other optional fields out.

Favourites need a non-anonymous identity (`icp identity new alice` once, then pass `--identity alice`):

```bash
icp canister call backend addFavourite '("apple-cake")' --identity alice
icp canister call backend listFavourites '()' --identity alice
icp canister call backend removeFavourite '("apple-cake")' --identity alice
```

Statistics are public:

```bash
icp canister call backend getStats '()'
```

Notes need a non-anonymous identity to add or delete; anyone can list them:

```bash
icp canister call backend addNote '("apple-cake", "Use half the sugar")' --identity alice
icp canister call backend listNotes '("apple-cake")'
icp canister call backend deleteNote '(0)' --identity alice
```

### Backend tests

The backend unit tests are in `backend/test/`, one `<Module>.test.mo` file per module in `backend/src/lib/`. Run them with:

```bash
cd backend
mops toolchain init
mops install
mops test
```

### Sign in

The app signs users in with [Internet Identity](https://internetcomputer.org/internet-identity). Anyone can browse and search recipes, but only signed-in users can add one: signed out, the "Add a recipe" page shows a "Sign in" button instead of the form, and the backend rejects `addRecipe` from the anonymous principal.

On mainnet, sign-in uses Internet Identity at `https://id.ai`. On the local network nothing goes online: `icp.yaml` sets `ii: true`, so `icp network start` also runs an Internet Identity canister, served at `http://id.ai.localhost:8000`. The frontend picks it automatically when it is opened on `localhost` or a `*.localhost` address (`frontend/src/auth.ts`); under `npm run dev`, `frontend/vite.config.ts` passes the local II URL in, since the app then runs on Vite's port. Create a new identity in the local II popup the first time; it only exists on your local network.

### Frontend dev server

With the backend deployed locally:

```bash
cd frontend
npm run dev
```

Vite proxies calls to the local network and injects the backend canister ID (see `frontend/vite.config.ts`). TypeScript bindings are generated from `backend/backend.did` by `@icp-sdk/bindgen` into `frontend/src/backend/api/` (git-ignored).

### Changing the backend API

After changing the Motoko interface, regenerate the Candid file so the frontend bindings follow:

```bash
cd backend
mops build
cp .mops/.build/backend.did backend.did
```

When you add, remove or change a public method or its rules, also update the guide in `backend/src/lib/ApiDoc.mo` and the method list in `backend/test/ApiDoc.test.mo`.

Stop the network with `icp network stop`.

## AI agent discovery (ICP MCP)

The app is discoverable by AI agents through the ICP MCP connector, following the [service-discoverability skill](https://skills.internetcomputer.org/skills/service-discoverability/SKILL.md). An agent reads, in order:

1. `/.well-known/ic-architecture` on the frontend: the list of the app's canisters.
2. The backend's `candid:service` metadata, which the Motoko recipe embeds in the wasm. Do not strip it.
3. `getApiDoc()` on the backend: a Markdown guide to the API (see [`backend/src/lib/ApiDoc.mo`](./backend/src/lib/ApiDoc.mo)).

### How the manifest is made

- The templates are in [`frontend/ic-architecture/`](./frontend/ic-architecture/), one per environment: `tmpl.<environment>.json` (`tmpl.local.json` and `tmpl.ic.json`).
- On each `icp deploy`, the `presync` step in [`frontend/canister.yaml`](./frontend/canister.yaml) picks the template for `$ICP_CLI_ENVIRONMENT`, fills in the canister ids with `envsubst` and writes `dist/.well-known/ic-architecture`. It fails the deploy if the template is missing or an id is left empty.
- [`frontend/public/_headers`](./frontend/public/_headers) makes the frontend serve that extensionless file as `Content-Type: application/json`.

Adding a new environment needs a new template. To make another canister visible to agents, add it to every template. List only canisters the app operator runs.

### Check it

```bash
curl -s https://xr3gt-2yaaa-aaack-aabsq-cai.icp.net/.well-known/ic-architecture | jq '.canisters[].id'
icp canister metadata backend candid:service -e ic      # should list getApiDoc
icp canister call backend getApiDoc '()' -e ic
```

Locally:

```bash
curl http://frontend.local.localhost:8000/.well-known/ic-architecture
```

### What publishing the manifest means

Publishing the manifest opts the app into ICP MCP and, for the operator, accepts the [ICP MCP App Operator Terms](https://internetcomputer.org/icp-mcp/app-operator-terms/). ICP MCP may then read and index the manifest, the Candid interface and `getApiDoc`, list the app, and make query calls, plus update calls for users who authorize them, using per-app Internet Identity principals. While the manifest is published, the operator must keep the interface docs and `getApiDoc` accurate.

- Registration is optional. To register, email `mcp@dfinity.org` with the operator's legal name and country, the origin domain, the declared canister ids, the privacy-policy URL and the terms version.
- To opt out, stop publishing the manifest (remove the `presync` step and the templates) and redeploy.
- Ending the agreement, or stopping ICP MCP from fetching the public site, needs a notice to `mcp@dfinity.org`.

`/.well-known/ii-derivation-origin` is not published, because the app signs in on its own default `icp.net` origin. It is only needed with a custom domain.

## Deploy to a Cloud Engine (opencloud.org)

The Cloud Engine console's "Your apps and services" page reads display metadata from canister environment variables (`settings.environment_variables` in each `canister.yaml`). All values are strings.

> **Current state:** `backend/canister.yaml` and `frontend/canister.yaml` do not set any `__META_*` variables or `service:*` metadata yet, and `frontend/public/` has no `favicon.svg` (only `icp.svg` and `vite.svg`). Until those are added, the console lists the two canisters on their own, without an app name, labels, icon or "Open" button. The snippets below show what to add.

| Variable | Set on | Effect in the console |
| --- | --- | --- |
| `__META_PROJECT` | both (`"Mom's Recipes"`) | App name. Canisters with the same value are grouped into one app. |
| `__META_NAME` | both (`"Backend"` / `"Frontend"`) | Label of each canister within the app. |
| `__META_MAIN_CANISTER` | frontend only (`"true"`) | Marks the entry point. The "Open" button and icon are read from this canister only. Set it on exactly one canister. |
| `__META_BASE_URL` | frontend only | Absolute `https://` URL the "Open" button goes to. It is also the base for the icon path. If it is missing or not `https://`, the button falls back to the canister's gateway URL. |
| `__META_ICON_PATH` | frontend only (`"/favicon.svg"`) | App icon, resolved against `__META_BASE_URL`, so both must be set. Serve it from `frontend/public/favicon.svg`. Don't use a `data:` URI. |

`frontend/canister.yaml`:

```yaml
settings:
  environment_variables:
    __META_PROJECT: "Mom's Recipes"
    __META_NAME: "Frontend"
    __META_MAIN_CANISTER: "true"
    __META_ICON_PATH: "/favicon.svg"
    # Known only after the first deploy, see step 3 below.
    # __META_BASE_URL: "https://<frontend-canister-id>.icp.net"
```

`backend/canister.yaml`:

```yaml
settings:
  environment_variables:
    __META_PROJECT: "Mom's Recipes"
    __META_NAME: "Backend"
```

### Deploy steps

Link your identity to the console once per machine (`icp identity link web <identity> --app opencloud.org`), then:

1. Deploy to the engine. Use `--engine <engine-name>` or `--subnet <subnet-id>` (shown on the engine's Settings page in the console):
   ```bash
   icp deploy -e ic --engine <engine-name>
   ```
2. Read the frontend canister id:
   ```bash
   icp canister status frontend -e ic -i
   ```
3. In `frontend/canister.yaml`, set `__META_BASE_URL: "https://<frontend-canister-id>.icp.net"`. It must be an absolute `https://` URL.
4. Redeploy with the same command as in step 1.
5. Check that the variables are set:
   ```bash
   icp canister settings show frontend -e ic
   ```

### Version metadata

Neither `canister.yaml` sets `service:version` or `service:git:*` metadata yet. The deploy skill recommends adding it under the recipe's `configuration.metadata`, for example:

```yaml
recipe:
  configuration:
    metadata:
      - name: "service:version"
        value: "0.1.0"
      - name: "service:git:sha"
        value: "$(git rev-parse HEAD)$(git diff --quiet HEAD 2>/dev/null || echo +dirty)"
      - name: "service:git:origin"
        value: "$(git remote get-url origin)"
      - name: "service:git:updated_at"
        value: "$(git log -1 --format=%cI)"
```

Bump `service:version` on every release. Don't put build timestamps such as `$(date)` in metadata, because they change the module hash on every build.

More details:

- [Deploy to Cloud Engine](https://skills.internetcomputer.org/skills/deploy-to-cloud-engine/)
- [Cloud Engine canisters](https://skills.internetcomputer.org/skills/cloud-engine-canisters/)
