import Array "mo:core/Array";
import Char "mo:core/Char";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import { test; suite; expect } "mo:test";
import Search "../src/lib/Search";
import Types "../src/types";
import SeedRecipes "../src/lib/SeedRecipes";
import PlaceholderRecipes "../src/lib/PlaceholderRecipes";
let recipes : [Types.Recipe] = SeedRecipes.all;

func trim(t : Text) : Text = Text.trim(t, #predicate(Char.isWhitespace));

func isSlug(id : Text) : Bool {
  if (id == "" or Text.startsWith(id, #text "-") or Text.endsWith(id, #text "-") or Text.contains(id, #text "--")) return false;
  for (c in id.chars()) {
    let ok = (c >= 'a' and c <= 'z') or (c >= '0' and c <= '9') or c == '-';
    if (not ok) return false;
  };
  true;
};

/// The N of the `**Servings:** N` line, if the Markdown has one.
func servingsLine(markdown : Text) : ?Text {
  for (line in Text.split(markdown, #char '\n')) {
    switch (Text.stripStart(trim(line), #text "**Servings:**")) {
      case (?rest) return ?trim(rest);
      case null {};
    };
  };
  null;
};

func hasLine(markdown : Text, wanted : Text) : Bool {
  for (line in Text.split(markdown, #char '\n')) {
    if (trim(line) == wanted) return true;
  };
  false;
};

func check(name : Text, ok : Bool) { if (not ok) expect.text(name).equal("") };

func checkTags(r : Types.Recipe) : Bool {
  if (r.tags.size() > 10) return false;
  var i = 0;
  for (t in r.tags.values()) {
    if (t == "" or t != trim(t) or t != Text.toLower(t) or t.size() > 30) return false;
    var j = 0;
    for (u in r.tags.values()) { if (i != j and t == u) return false; j += 1 };
    i += 1;
  };
  true;
};

suite("SeedRecipes", func() {
  test("ids are slugs", func() {
    for (r in recipes.values()) check("id is not a slug: " # r.id, isSlug(r.id));
  });

  test("ids are unique inside the list", func() {
    for (i in recipes.keys()) {
      for (j in recipes.keys()) {
        if (i < j) check("duplicate id: " # recipes[i].id, recipes[i].id != recipes[j].id);
      };
    };
  });

  test("title is set and starts the Markdown", func() {
    for (r in recipes.values()) {
      check("empty title: " # r.id, r.title != "");
      check("Markdown heading differs from title: " # r.id, Text.startsWith(r.markdown, #text("# " # r.title # "\n")));
    };
  });

  test("servings is at least 1 and matches the Servings line", func() {
    for (r in recipes.values()) {
      check("servings < 1: " # r.id, r.servings >= 1);
      switch (servingsLine(r.markdown)) {
        case (?n) check("Servings line differs: " # r.id, n == Nat.toText(r.servings));
        case null {};
      };
    };
  });

  test("has ingredients and a Steps section", func() {
    for (r in recipes.values()) {
      check("no ingredients: " # r.id, Search.ingredients(r.markdown).size() > 0);
      check("no ## Steps section: " # r.id, hasLine(r.markdown, "## Steps"));
    };
  });

  test("tags follow the addRecipe rules", func() {
    for (r in recipes.values()) check("bad tags: " # r.id, checkTags(r));
  });

  test("author is null", func() {
    for (r in recipes.values()) check("author set: " # r.id, r.author == null);
  });

  test("prepMinutes and cookMinutes are at most 1440", func() {
    for (r in recipes.values()) {
      for (m in [r.prepMinutes, r.cookMinutes].values()) {
        switch (m) { case (?n) check("minutes > 1440: " # r.id, n <= 1440); case null {} };
      };
    };
  });

  test("has 12 recipes, as README.md says", func() {
    expect.nat(recipes.size()).equal(12);
  });

  test("ids are unique across placeholder and seed recipes", func() {
    for (s in recipes.values()) {
      for (p in PlaceholderRecipes.all.values()) check("id shared with placeholder: " # s.id, s.id != p.id);
    };
  });

});
