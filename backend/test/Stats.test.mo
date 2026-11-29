import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Set "mo:core/Set";
import Text "mo:core/Text";
import { test; suite; expect } "mo:test";
import Favourites "../src/lib/Favourites";
import Stats "../src/lib/Stats";
import Types "../src/types";

let alice = Principal.fromText("aaaaa-aa");
let bob = Principal.fromText("2vxsx-fae");

func recipe(id : Text, tags : [Text]) : Types.Recipe = {
  id; title = "T " # id; markdown = ""; servings = 1; tags; author = null;
  prepMinutes = null; cookMinutes = null; difficulty = null;
};

let store = func() : Favourites.Store = Map.empty<Principal, Set.Set<Text>>();

suite("Stats", func() {
  test("empty added list", func() {
    let s = Stats.compute([recipe("a", ["x"])], List.empty(), store(), Map.empty());
    expect.nat(s.totalRecipes).equal(1);
    expect.nat(s.userRecipes).equal(0);
    expect.bool(s.newestRecipeAt == null).isTrue();
    expect.nat(s.topFavourites.size()).equal(0);
  });

  test("tags count once per recipe, ties by tag, max 10", func() {
    let added = List.fromArray<Types.Recipe>([recipe("b", ["z", "z", "a"])]);
    let s = Stats.compute([recipe("a", ["z"])], added, store(), Map.empty());
    expect.nat(s.topTags.size()).equal(2);
    expect.text(s.topTags[0].tag).equal("z");
    expect.nat(s.topTags[0].count).equal(2);
    expect.text(s.topTags[1].tag).equal("a");
    let many = Stats.compute([recipe("m", ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"])], List.empty(), store(), Map.empty());
    expect.nat(many.topTags.size()).equal(10);
    expect.text(many.topTags[0].tag).equal("a");
  });

  test("favourites skip deleted recipes, order by count then catalog order", func() {
    let st = store();
    Favourites.add(st, alice, "b");
    Favourites.add(st, bob, "b");
    Favourites.add(st, alice, "a");
    Favourites.add(st, alice, "gone");
    let s = Stats.compute([recipe("a", [])], List.fromArray([recipe("b", [])]), st, Map.empty());
    expect.nat(s.topFavourites.size()).equal(2);
    expect.text(s.topFavourites[0].id).equal("b");
    expect.nat(s.topFavourites[0].count).equal(2);
    expect.text(s.topFavourites[1].id).equal("a");
  });

  test("newest ignores entries of recipes not in added", func() {
    let at = Map.empty<Text, Int>();
    Map.add(at, Text.compare, "b", 5);
    Map.add(at, Text.compare, "c", 9);
    Map.add(at, Text.compare, "deleted", 99);
    let s = Stats.compute([], List.fromArray([recipe("b", []), recipe("c", [])]), store(), at);
    expect.bool(s.newestRecipeAt == ?9).isTrue();
  });
});
