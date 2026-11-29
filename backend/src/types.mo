module {
  /// How hard a recipe is to make.
  public type Difficulty = { #easy; #medium; #hard };

  /// A recipe; `markdown` holds the full recipe body (ingredients, steps, notes).
  public type Recipe = {
    id : Text;
    title : Text;
    markdown : Text;
    /// Number of servings the ingredient amounts in `markdown` are written for.
    servings : Nat;
    /// Short lowercase labels such as "soup" or "vegetarian"; may be empty.
    tags : [Text];
    /// The principal that added the recipe; `null` for placeholder recipes and
    /// for recipes added before authors were stored.
    author : ?Principal;
    /// Preparation time in minutes; `null` if not given.
    prepMinutes : ?Nat;
    /// Cooking time in minutes; `null` if not given.
    cookMinutes : ?Nat;
    /// `null` if not given.
    difficulty : ?Difficulty;
  };

  /// A previous version of a user-added recipe, kept when `updateRecipe` replaced it.
  public type RecipeVersion = {
    /// Per-recipe version number: 1 for the first version kept, then 2, 3, ... Numbers are never reused or renumbered while the recipe exists.
    version : Nat;
    /// Time (`Time.now()`, nanoseconds since 1970-01-01 UTC) of the `updateRecipe` call that replaced this version.
    replacedAt : Int;
    /// The recipe exactly as it was stored before that update (no photo).
    recipe : Recipe;
  };

  /// Entry returned by `listRecipeVersions`.
  public type RecipeVersionSummary = { version : Nat; replacedAt : Int; title : Text };

  /// An image attached to a recipe. `data` holds the raw file bytes.
  public type Photo = {
    /// MIME type: "image/jpeg", "image/png" or "image/webp".
    contentType : Text;
    data : Blob;
  };

  /// Lightweight entry for listing recipes without shipping every body.
  public type RecipeSummary = {
    /// Same id as the full recipe; pass it to `getRecipe`.
    id : Text;
    /// The recipe's name.
    title : Text;
    /// The recipe's short intro text, at most about 200 characters; "" when it has none.
    description : Text;
    /// Number of servings the recipe is written for.
    servings : Nat;
    /// Same as `Recipe.tags`: short lowercase labels; may be empty.
    tags : [Text];
    /// Whether the recipe has a photo; fetch it with `getRecipePhoto`.
    hasPhoto : Bool;
  };

  /// One recipe that uses at least one of the ingredients the user has.
  public type IngredientMatch = {
    /// The recipe, as returned by `listRecipes`.
    recipe : RecipeSummary;
    /// The recipe's ingredient lines that the user has, exactly as written in the recipe (e.g. "1 egg"), in recipe order.
    matched : [Text];
    /// The recipe's ingredient lines that the user does not have, exactly as written, in recipe order.
    missing : [Text];
  };

  /// Input for `addRecipe`. The backend validates it, builds the Markdown
  /// body and assigns the id.
  public type NewRecipe = {
    name : Text;
    description : Text;
    servings : Nat;
    ingredients : [Text];
    steps : [Text];
    /// Optional so callers built before tags existed (which omit the field)
    /// stay compatible; `null` means no tags.
    tags : ?[Text];
    /// Optional for the same reason as `tags`; `null` means "not given".
    /// Minutes must be between 0 and `Recipes.maxMinutes`.
    prepMinutes : ?Nat;
    cookMinutes : ?Nat;
    difficulty : ?Difficulty;
    /// Optional so callers that omit the field stay compatible; `null` means
    /// no photo. JPEG, PNG or WebP, at most 1 MiB.
    photo : ?Photo;
  };

  /// A note a signed-in user added to a recipe, such as a tip or a change they made.
  public type Note = {
    /// Unique id, assigned in order from 0 and never reused.
    id : Nat;
    /// Id of the recipe the note belongs to.
    recipeId : Text;
    /// Principal of the user who added the note.
    author : Principal;
    /// The note, trimmed, at most 500 characters.
    text : Text;
    /// Time the note was added: nanoseconds since 1970-01-01 UTC.
    createdAt : Int;
  };

  /// How many recipes carry a tag.
  public type TagCount = {
    /// The tag as stored (trimmed, lowercase).
    tag : Text;
    /// Number of recipes that have the tag.
    count : Nat;
  };

  /// How many users marked a recipe as favourite.
  public type FavouriteCount = {
    /// Id of the recipe.
    id : Text;
    /// Title of the recipe.
    title : Text;
    /// Number of principals that have the recipe in their favourites; at least 1.
    count : Nat;
  };

  /// Statistics about the recipe catalog, returned by `getStats`.
  public type RecipeStats = {
    /// Placeholder, seed and added recipes (the length of `listRecipes`).
    totalRecipes : Nat;
    /// Recipes added through `addRecipe` that still exist.
    userRecipes : Nat;
    /// The most used tags, at most 10, most used first, ties by tag.
    topTags : [TagCount];
    /// The most favourited recipes, at most 10, most favourited first, ties in `listRecipes` order.
    topFavourites : [FavouriteCount];
    /// Time the newest still existing added recipe was added, in nanoseconds
    /// since 1970-01-01 UTC; `null` when no recipe has a recorded add time.
    newestRecipeAt : ?Int;
  };
};
