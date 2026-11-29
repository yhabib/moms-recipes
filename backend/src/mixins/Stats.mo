import List "mo:core/List";
import Map "mo:core/Map";
import Favourites "../lib/Favourites";
import StatsLib "../lib/Stats";
import Types "../types";

/// Public recipe statistics. main.mo injects the hard-coded `placeholders`, the
/// persistent `added` list, the persistent `favourites` store and the
/// persistent `addedAt` map from recipe id to the time the recipe was added.
mixin (
  placeholders : [Types.Recipe],
  added : List.List<Types.Recipe>,
  favourites : Favourites.Store,
  addedAt : Map.Map<Text, Int>,
) {
  /// Statistics about the recipe catalog; anyone may call it. `totalRecipes`
  /// counts placeholder, seed and added recipes; `userRecipes` counts added
  /// recipes that still exist. `topTags` lists up to 10 tags by number of
  /// recipes (ties by tag); `topFavourites` lists up to 10 existing recipes by
  /// number of users who favourited them (ties in `listRecipes` order).
  /// `newestRecipeAt` is the add time of the newest added recipe, in
  /// nanoseconds since 1970, or `null` if no recipe has a recorded add time.
  public query func getStats() : async Types.RecipeStats {
    StatsLib.compute(placeholders, added, favourites, addedAt);
  };
}
