import Array "mo:core/Array";
import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Set "mo:core/Set";
import LegacyRecipes "lib/LegacyRecipes";
import Limits "lib/Limits";
import Notes "lib/Notes";
import RecipeVersionsLib "lib/RecipeVersions";
import PlaceholderRecipes "lib/PlaceholderRecipes";
import SeedRecipes "lib/SeedRecipes";
import ApiDocMixin "mixins/ApiDoc";
import NotesMixin "mixins/Notes";
import RecipeImportMixin "mixins/RecipeImport";
import RecipeVersionsMixin "mixins/RecipeVersions";
import RecipesMixin "mixins/Recipes";
import StatsMixin "mixins/Stats";
import Types "types";

actor {
  // Persistent variables: the project builds with --default-persistent-actors,
  // so their values survive upgrades and an initializer runs only when an
  // install or upgrade first introduces the variable.

  // Recipes added before task #15, stored without `servings`. Kept with its
  // old type so upgrades from those versions stay compatible; nothing writes
  // to it any more.
  let addedRecipes = List.empty<LegacyRecipes.RecipeV1>();

  // Recipes added between task #15 and task #24, stored without `tags`. On the
  // upgrade that introduced it, it started as a copy of `addedRecipes` with
  // `servings` read from the Markdown. Kept with its old type so upgrades from
  // those versions stay compatible; nothing writes to it any more.
  let addedRecipesWithServings = LegacyRecipes.withServings(addedRecipes);

  // Recipes added between task #24 and task #47, stored without
  // `prepMinutes`, `cookMinutes` and `difficulty`. On the upgrade that
  // introduced it, it started as a copy of `addedRecipesWithServings` with no
  // tags. Kept with its old type so upgrades from those versions stay
  // compatible; nothing writes to it any more.
  let addedRecipesWithTags = LegacyRecipes.withTags(addedRecipesWithServings);

  // Recipes added between task #47 and task #56, stored without `author`. On
  // the upgrade that introduced it, it started as a copy of
  // `addedRecipesWithTags` with no prep time, cook time or difficulty. Kept
  // with its old type so upgrades from those versions stay compatible; nothing
  // writes to it any more.
  let addedRecipesWithDetails = LegacyRecipes.withDetails(addedRecipesWithTags);

  // Recipes added through `addRecipe`, in insertion order. On the upgrade that
  // introduces it, it starts as a copy of `addedRecipesWithDetails` with no
  // author.
  let addedRecipesWithAuthor = LegacyRecipes.withAuthor(addedRecipesWithDetails);

  // Photos of recipes added through `addRecipe`, keyed by recipe id. Kept
  // apart from the recipes so `Types.Recipe` (the element type of
  // `addedRecipesWithAuthor`) does not change when photos are added. Recipes
  // without a photo have no entry.
  let recipePhotos = Map.empty<Text, Types.Photo>();

  // Favourite recipe ids per signed-in principal, written by `addFavourite`
  // and `removeFavourite`. Ids of recipes that no longer exist are skipped
  // when listing.
  let favouritesByUser = Map.empty<Principal, Set.Set<Text>>();

  // Previous versions of each recipe in `addedRecipesWithAuthor`, keyed by recipe id, oldest first, at most 20 per recipe. Written by `updateRecipe`, dropped by `deleteRecipe`. Starts empty on the upgrade that introduces it.
  let recipeVersions = RecipeVersionsLib.empty();

  // Recipe notes written by `addNote`: the notes of each recipe, which recipe
  // each note id belongs to, the next note id and each author's count of notes
  // added on the current UTC day.
  let recipeNotes = Notes.empty();

  // Time (`Time.now()`, nanoseconds since 1970) at which each recipe in `addedRecipesWithAuthor` was added through `addRecipe`, keyed by recipe id. Recipes added before this map existed, and placeholder and seed recipes, have no entry.
  let recipeAddedAt = Map.empty<Text, Int>();

  // Per signed-in principal, how many limited write calls they made on the current UTC day (see `Limits.mo`).
  let writeLimits = Limits.empty();

  // The placeholder and seed recipes are hard-coded in the code, not stored in
  // actor state; they are served first, followed by the added recipes. They
  // have no photos.
  include RecipesMixin(Array.concat(PlaceholderRecipes.all, SeedRecipes.all), addedRecipesWithAuthor, recipePhotos, favouritesByUser, recipeAddedAt, recipeVersions, writeLimits);

  // Previous versions of recipes: list and get.
  include RecipeVersionsMixin(recipeVersions);

  // Recipe statistics: counts, top tags, top favourites, newest add time.
  include StatsMixin(Array.concat(PlaceholderRecipes.all, SeedRecipes.all), addedRecipesWithAuthor, favouritesByUser, recipeAddedAt);

  // Notes on recipes: add, list and delete.
  include NotesMixin(Array.concat(PlaceholderRecipes.all, SeedRecipes.all), addedRecipesWithAuthor, recipeNotes);

  // Fetches a recipe web page and returns a draft; adds no state.
  include RecipeImportMixin();

  // Markdown guide to this API for AI agents; adds no state.
  include ApiDocMixin();
};
