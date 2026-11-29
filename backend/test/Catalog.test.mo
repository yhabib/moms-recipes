import Array "mo:core/Array";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import { test; suite; expect } "mo:test";
import Catalog "../src/lib/Catalog";
import Favourites "../src/lib/Favourites";
import Types "../src/types";

let alice = Principal.fromText("aaaaa-aa");
let bob = Principal.fromText("2ibo7-dia");
let anon = Principal.fromText("2vxsx-fae");

func recipe(id : Text, title : Text, ingredients : [Text], author : ?Principal) : Types.Recipe = {
  id;
  title;
  markdown = "# " # title # "\n\n## Ingredients\n\n" # Text.join(Array.map<Text, Text>(ingredients, func i = "- " # i).values(), "\n") # "\n\n## Steps\n\n1. Mix with parsley.\n";
  servings = 2;
  tags = [];
  author;
  prepMinutes = null;
  cookMinutes = null;
  difficulty = null;
};

func ids(rs : [Types.Recipe]) : [Text] = Array.map<Types.Recipe, Text>(rs, func r = r.id);
func summary(r : Types.Recipe) : Types.RecipeSummary = {
  id = r.id;
  title = "S:" # r.title;
  description = "";
  servings = r.servings;
  tags = [];
  hasPhoto = false;
};
func mids(ms : [Types.IngredientMatch]) : [Text] = Array.map<Types.IngredientMatch, Text>(ms, func m = m.recipe.id);
func eqT(a : [Text], b : [Text]) { expect.array<Text>(a, func t = t, Text.equal).equal(b) };

suite("Catalog.search", func() {
  let soup = recipe("soup", "Tomato Soup", ["tomato", "onion"], null);
  let salad = recipe("salad", "Green Salad", ["lettuce", "Tomato"], null);
  let bread = recipe("bread", "Bread", ["flour", "water"], null);
  let all = [soup, salad, bread];

  test("finds title and ingredient hits in input order", func() {
    eqT(ids(Catalog.search(all, "tomato")), ["soup", "salad"]);
    eqT(ids(Catalog.search(all, "flour")), ["bread"]);
    eqT(ids(Catalog.search(all, "bread")), ["bread"]);
  });
  test("ignores case and surrounding spaces", func() {
    eqT(ids(Catalog.search(all, "  TOMATO \n")), ["soup", "salad"]);
  });
  test("does not search the steps", func() {
    eqT(ids(Catalog.search(all, "parsley")), []);
  });
  test("blank query gives []", func() {
    eqT(ids(Catalog.search(all, "   ")), []);
    eqT(ids(Catalog.search(all, "")), []);
  });
  test("101 characters give [], 100 are searched", func() {
    let hundred = Text.join(Array.tabulate<Text>(100, func _ = "a").values(), "");
    let long = recipe("long", hundred, [], null);
    eqT(ids(Catalog.search([long], hundred)), ["long"]);
    eqT(ids(Catalog.search([long], hundred # "a")), []);
  });
});

suite("Catalog.rankMatches", func() {
  test("leaves out recipes without a matched line", func() {
    let a = recipe("a", "A", ["egg"], null);
    let b = recipe("b", "B", ["flour"], null);
    eqT(mids(Catalog.rankMatches([a, b], ["egg"], summary)), ["a"]);
  });
  test("more matched lines rank first", func() {
    let a = recipe("a", "A", ["egg", "flour"], null);
    let b = recipe("b", "B", ["egg", "flour", "milk"], null);
    eqT(mids(Catalog.rankMatches([a, b], ["egg", "flour", "milk"], summary)), ["b", "a"]);
  });
  test("equal matched, fewer missing first", func() {
    let a = recipe("a", "A", ["egg", "flour", "milk"], null);
    let b = recipe("b", "B", ["egg", "salt"], null);
    eqT(mids(Catalog.rankMatches([a, b], ["egg"], summary)), ["b", "a"]);
  });
  test("full ties keep input order", func() {
    let a = recipe("a", "A", ["egg", "salt"], null);
    let b = recipe("b", "B", ["egg", "milk"], null);
    let c = recipe("c", "C", ["egg", "oil"], null);
    eqT(mids(Catalog.rankMatches([a, b, c], ["egg"], summary)), ["a", "b", "c"]);
  });
  test("matched and missing keep recipe order and text as written", func() {
    let a = recipe("a", "A", ["2 Eggs", "1 cup Flour", "Pinch of salt", "3 EGG yolks"], null);
    let r = Catalog.rankMatches([a], ["egg"], summary);
    eqT(r[0].matched, ["2 Eggs", "3 EGG yolks"]);
    eqT(r[0].missing, ["1 cup Flour", "Pinch of salt"]);
  });
  test("blank entries only give []", func() {
    let a = recipe("a", "A", ["egg"], null);
    expect.nat(Catalog.rankMatches([a], ["", "  "], summary).size()).equal(0);
    expect.nat(Catalog.rankMatches([a], [], summary).size()).equal(0);
  });
  test("summary is applied to each result", func() {
    let a = recipe("a", "A", ["egg"], null);
    expect.text(Catalog.rankMatches([a], ["egg"], summary)[0].recipe.title).equal("S:A");
  });
});

suite("Catalog.favourites", func() {
  let a = recipe("a", "A", ["x"], null);
  let b = recipe("b", "B", ["x"], null);
  let c = recipe("c", "C", ["x"], null);
  let all = [a, b, c];
  func store() : Favourites.Store {
    let s : Favourites.Store = Map.empty();
    Favourites.add(s, alice, "c");
    Favourites.add(s, alice, "a");
    Favourites.add(s, alice, "gone");
    Favourites.add(s, bob, "b");
    s;
  };
  test("anonymous caller gets []", func() {
    let s = store();
    Favourites.add(s, anon, "a");
    eqT(ids(Catalog.favourites(all, s, anon)), []);
  });
  test("only the caller's favourites, in input order, skipping unknown ids", func() {
    eqT(ids(Catalog.favourites(all, store(), alice)), ["a", "c"]);
  });
  test("another user's favourites are not returned", func() {
    eqT(ids(Catalog.favourites(all, store(), bob)), ["b"]);
  });
  test("caller without favourites gets []", func() {
    eqT(ids(Catalog.favourites(all, Map.empty(), alice)), []);
  });
});

suite("Catalog.editableIndex", func() {
  let msg = "Only the recipe's author can change it";
  let builtIn = [recipe("seed", "Seed", ["x"], ?alice)];
  let added = [
    recipe("one", "One", ["x"], ?bob),
    recipe("two", "Two", ["x"], ?alice),
    recipe("old", "Old", ["x"], null),
  ];
  func check(id : Text, who : Principal, expected : { #ok : Nat; #err : Text }) {
    switch (Catalog.editableIndex(builtIn, added, id, who), expected) {
      case (#ok i, #ok j) expect.nat(i).equal(j);
      case (#err e, #err f) expect.text(e).equal(f);
      case _ expect.bool(true).equal(false);
    };
  };
  test("author gets the index", func() {
    check("two", alice, #ok 1);
    check("one", bob, #ok 0);
  });
  test("other principal is refused", func() { check("two", bob, #err msg) });
  test("anonymous is refused", func() { check("two", anon, #err msg) });
  test("recipe without author is refused", func() { check("old", alice, #err msg) });
  test("built-in recipe is refused", func() { check("seed", alice, #err msg) });
  test("unknown id", func() { check("nope", alice, #err "Recipe not found") });
});
