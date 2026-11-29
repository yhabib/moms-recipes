import Array "mo:core/Array";
import Text "mo:core/Text";
import { test; suite; expect } "mo:test";
import ApiDoc "../src/lib/ApiDoc";

// Every public method in backend.did except getApiDoc itself.
let methods = [
  "addFavourite", "addNote", "addRecipe", "canEditRecipe", "deleteNote", "deleteRecipe",
  "getRecipe", "getRecipePhoto", "getRecipeVersion", "getStats", "importRecipeFromUrl",
  "listFavourites", "listNotes", "listRecipeVersions", "listRecipes", "matchIngredients",
  "removeFavourite", "searchRecipes", "transformRecipePage", "updateRecipe",
];

// Update methods that change state.
let stateChanging = [
  "addFavourite", "addNote", "addRecipe", "deleteNote", "deleteRecipe", "removeFavourite", "updateRecipe",
];

let doc = ApiDoc.markdown;

// The list item that documents `name`: from "- `name(" to the next line break.
func entry(name : Text) : Text {
  let parts = Array.fromIter<Text>(Text.split(doc, #text("- `" # name # "(")));
  if (parts.size() < 2) return "";
  Array.fromIter<Text>(Text.split(parts[1], #char '\n'))[0];
};

suite("ApiDoc", func() {
  test("is not empty and starts with a heading", func() {
    expect.bool(doc.size() > 0).isTrue();
    expect.bool(Text.startsWith(doc, #text "# ")).isTrue();
  });

  test("mentions every public method", func() {
    for (m in methods.values()) {
      expect.bool(Text.contains(doc, #text m)).isTrue();
    };
  });

  test("marks every update method as changing state, and the outcall", func() {
    for (m in stateChanging.values()) {
      expect.bool(Text.contains(doc, #text("- `" # m # "("))).isTrue();
    };
    expect.bool(Text.contains(doc, #text "**change state**")).isTrue();
    expect.bool(Text.contains(doc, #text "Update calls (sign-in required, change state)")).isTrue();
    expect.bool(Text.contains(doc, #text "HTTPS outcall")).isTrue();
    expect.bool(Text.contains(doc, #text "the canister pays the cycles")).isTrue();
  });

  test("marks the deletions as irreversible", func() {
    expect.bool(Text.contains(entry("deleteRecipe"), #text "Irreversible")).isTrue();
    expect.bool(Text.contains(entry("deleteNote"), #text "Irreversible")).isTrue();
  });

  test("never lists a state-changing method under the read-only queries", func() {
    let parts = Array.fromIter<Text>(Text.split(doc, #text "## Update calls"));
    let readOnly = parts[0];
    for (m in stateChanging.values()) {
      expect.bool(Text.contains(readOnly, #text("`" # m # "("))).isFalse();
    };
  });
});
