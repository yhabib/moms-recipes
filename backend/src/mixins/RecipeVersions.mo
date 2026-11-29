import RecipeVersionsLib "../lib/RecipeVersions";
import Types "../types";

/// Public recipe history API. main.mo injects the persistent `versions` store
/// of previous recipe versions, written by `updateRecipe` and dropped by
/// `deleteRecipe`.
mixin (versions : RecipeVersionsLib.Store) {
  /// The kept previous versions of the recipe with this id, newest first.
  /// Returns [] for unknown ids, placeholder and seed recipes and recipes that
  /// were never edited.
  public query func listRecipeVersions(id : Text) : async [Types.RecipeVersionSummary] {
    RecipeVersionsLib.list(versions, id);
  };

  /// Version number `n` of the recipe with this id, or null if the id or the
  /// number is unknown or the version was dropped.
  public query func getRecipeVersion(id : Text, n : Nat) : async ?Types.RecipeVersion {
    RecipeVersionsLib.get(versions, id, n);
  };
};
