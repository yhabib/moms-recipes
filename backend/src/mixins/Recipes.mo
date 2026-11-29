import Array "mo:core/Array";
import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Catalog "../lib/Catalog";
import Favourites "../lib/Favourites";
import Limits "../lib/Limits";
import RecipesLib "../lib/Recipes";
import RecipeVersionsLib "../lib/RecipeVersions";
import Search "../lib/Search";
import Summary "../lib/Summary";
import Types "../types";

/// Public recipe API. main.mo injects the hard-coded `placeholders` and the
/// persistent `added` list, which keeps user-added recipes in insertion order,
/// the persistent `photos` map from recipe id to that recipe's photo, and the
/// persistent `favourites` store, keyed by the caller's principal, and the
/// persistent `addedAt` map from recipe id to the time the recipe was added,
/// and the persistent `versions` store of previous recipe versions, and the
/// persistent `limits` store of daily write counts per caller.
mixin (
  placeholders : [Types.Recipe],
  added : List.List<Types.Recipe>,
  photos : Map.Map<Text, Types.Photo>,
  favourites : Favourites.Store,
  addedAt : Map.Map<Text, Int>,
  versions : RecipeVersionsLib.Store,
  limits : Limits.Store,
) {
  let signInError = "Sign in to save favourites.";

  func findRecipe(id : Text) : ?Types.Recipe {
    switch (Array.find<Types.Recipe>(placeholders, func r = r.id == id)) {
      case (?r) ?r;
      case null List.find<Types.Recipe>(added, func r = r.id == id);
    };
  };

  func summary(r : Types.Recipe) : Types.RecipeSummary = {
    id = r.id;
    title = r.title;
    description = Summary.description(r.markdown);
    servings = r.servings;
    tags = r.tags;
    hasPhoto = Map.containsKey(photos, Text.compare, r.id);
  };

  public query func listRecipes() : async [Types.RecipeSummary] {
    Array.concat(
      Array.map<Types.Recipe, Types.RecipeSummary>(placeholders, summary),
      List.toArray(List.map<Types.Recipe, Types.RecipeSummary>(added, summary)),
    );
  };

  /// Recipes whose title or ingredient lines match `searchText`, best match first.
  /// Case, surrounding whitespace and simple plurals (egg/eggs, tomatoes/tomato) are
  /// ignored. Order: whole-word match in the title, part-of-word match in the title
  /// (`tom` in "Tomato soup"), whole-word match in an ingredient line, part-of-word
  /// match in an ingredient line; a recipe gets its best rank, and recipes with the
  /// same rank keep `listRecipes` order. Steps and description are not searched.
  /// Blank or over-long (more than 100 characters) queries return [].
  public query func searchRecipes(searchText : Text) : async [Types.RecipeSummary] {
    Array.map<Types.Recipe, Types.RecipeSummary>(Search.search(Array.concat(placeholders, List.toArray(added)), searchText), summary);
  };

  /// Recipes that use at least one of the ingredients in `have`, best match first:
  /// most matched lines, then fewest missing, then `listRecipes` order. Matching
  /// ignores case and plurals such as eggs/egg. Each result lists the recipe's
  /// ingredient lines the caller has (`matched`) and does not have (`missing`), as
  /// written. Blank entries and entries over 100 characters are ignored, at most 50
  /// are used; no usable entries returns [].
  public query func matchIngredients(have : [Text]) : async [Types.IngredientMatch] {
    Catalog.rankMatches(Array.concat(placeholders, List.toArray(added)), have, summary);
  };

  public query func getRecipe(id : Text) : async ?Types.Recipe {
    findRecipe(id);
  };

  /// Adds a recipe and returns its id, or a readable error if the input is invalid.
  /// The caller must be signed in (not the anonymous principal) and is stored as
  /// the recipe's `author`.
  // Limited per caller per day (see `Limits.mo`).
  public shared ({ caller }) func addRecipe(input : Types.NewRecipe) : async Result.Result<Text, Text> {
    if (Principal.isAnonymous(caller)) return #err("Sign in to add a recipe");
    switch (Limits.take(limits, caller, #addRecipe, Time.now())) { case (#err(e)) return #err(e); case (#ok) {} };
    switch (RecipesLib.create(input, caller, func id = findRecipe(id) != null)) {
      case (#err(e)) #err(e);
      case (#ok(recipe)) {
        List.add(added, recipe);
        Map.add(addedAt, Text.compare, recipe.id, Time.now());
        switch (input.photo) {
          case (?photo) Map.add(photos, Text.compare, recipe.id, photo);
          case null {};
        };
        #ok(recipe.id);
      };
    };
  };

  /// Adds a recipe to the caller's favourites. Anonymous callers and unknown
  /// recipe ids get `#err`; adding a recipe that is already a favourite is `#ok`.
  // Limited per caller per day (see `Limits.mo`).
  public shared ({ caller }) func addFavourite(recipeId : Text) : async Result.Result<(), Text> {
    if (Principal.isAnonymous(caller)) return #err(signInError);
    switch (Limits.take(limits, caller, #favourite, Time.now())) { case (#err(e)) return #err(e); case (#ok) {} };
    if (findRecipe(recipeId) == null) return #err("Recipe not found.");
    Favourites.add(favourites, caller, recipeId);
    #ok;
  };

  /// Removes a recipe from the caller's favourites. Anonymous callers get
  /// `#err`; removing an id that is not a favourite is `#ok`.
  // Limited per caller per day (see `Limits.mo`).
  public shared ({ caller }) func removeFavourite(recipeId : Text) : async Result.Result<(), Text> {
    if (Principal.isAnonymous(caller)) return #err(signInError);
    switch (Limits.take(limits, caller, #favourite, Time.now())) { case (#err(e)) return #err(e); case (#ok) {} };
    Favourites.remove(favourites, caller, recipeId);
    #ok;
  };

  /// The caller's favourite recipes, in `listRecipes` order. Anonymous callers
  /// and callers without favourites get []; ids of missing recipes are skipped.
  public shared query ({ caller }) func listFavourites() : async [Types.RecipeSummary] {
    Array.map<Types.Recipe, Types.RecipeSummary>(Catalog.favourites(Array.concat(placeholders, List.toArray(added)), favourites, caller), summary);
  };

  /// The photo of the recipe with this id, or null if it has none or does not exist.
  public query func getRecipePhoto(id : Text) : async ?Types.Photo {
    Map.get(photos, Text.compare, id);
  };

  /// Index in `added` of the recipe with this id if `caller` may edit it,
  /// otherwise a short readable reason. Shared by `canEditRecipe`,
  /// `updateRecipe` and `deleteRecipe`.
  func editableIndex(id : Text, caller : Principal) : Result.Result<Nat, Text> {
    Catalog.editableIndex(placeholders, List.toArray(added), id, caller);
  };

  /// True if the caller may edit the recipe: the caller is not anonymous and
  /// is the stored `author` of this user-added recipe. Placeholder and seed
  /// recipes, recipes added before authors were stored, and unknown ids
  /// return false.
  public shared query ({ caller }) func canEditRecipe(id : Text) : async Bool {
    Result.isOk(editableIndex(id, caller));
  };

  /// Replaces the recipe with this id by one built from `input`, validated like
  /// `addRecipe`. Only the recipe's author may call it (see `canEditRecipe`).
  /// The id, author and position in the list stay the same, even when the name
  /// changes, so links keep working. A new `photo` replaces the stored one;
  /// `photo = null` keeps it. Each successful call first keeps the recipe as it
  /// was before as a new version (see `listRecipeVersions`). Returns `#err`
  /// with a short message otherwise and keeps no version.
  // Limited per caller per day (see `Limits.mo`).
  public shared ({ caller }) func updateRecipe(id : Text, input : Types.NewRecipe) : async Result.Result<(), Text> {
    switch (Limits.take(limits, caller, #updateRecipe, Time.now())) { case (#err(e)) return #err(e); case (#ok) {} };
    let i = switch (editableIndex(id, caller)) {
      case (#ok(i)) i;
      case (#err(e)) return #err(e);
    };
    switch (RecipesLib.update(List.at(added, i), input)) {
      case (#err(e)) #err(e);
      case (#ok(recipe)) {
        RecipeVersionsLib.record(versions, List.at(added, i), Time.now());
        List.put(added, i, recipe);
        switch (input.photo) {
          case (?photo) Map.add(photos, Text.compare, id, photo);
          case null {};
        };
        #ok;
      };
    };
  };

  /// Deletes the recipe with this id, its photo and its versions. Only the recipe's author
  /// may call it (see `canEditRecipe`); the other recipes keep their order.
  /// Returns `#err` with a short message otherwise.
  // Limited per caller per day (see `Limits.mo`).
  public shared ({ caller }) func deleteRecipe(id : Text) : async Result.Result<(), Text> {
    switch (Limits.take(limits, caller, #deleteRecipe, Time.now())) { case (#err(e)) return #err(e); case (#ok) {} };
    switch (editableIndex(id, caller)) {
      case (#err(e)) #err(e);
      case (#ok(_)) {
        List.retain<Types.Recipe>(added, func r = r.id != id);
        Map.remove(photos, Text.compare, id);
        RecipeVersionsLib.remove(versions, id);
        Map.remove(addedAt, Text.compare, id);
        #ok;
      };
    };
  };
};
