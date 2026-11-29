import Array "mo:core/Array";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import { test; suite; expect } "mo:test";
import Pantry "../src/lib/Pantry";
import Types "../src/types";

func texts(a : [Text]) : Text = "[" # Text.join(a.vals(), ", ") # "]";
func eqTexts(actual : [Text], expected : [Text]) {
  expect.text(texts(actual)).equal(texts(expected));
};
func recipe(markdown : Text) : Types.Recipe = {
  id = "r";
  title = "R";
  markdown;
  servings = 2;
  tags = [];
  author = null;
  prepMinutes = null;
  cookMinutes = null;
  difficulty = null;
};

suite("Pantry.words", func() {
  test("splits on punctuation, spaces and slash", func() {
    eqTexts(Pantry.words("1/2 cup Brown-Lentils, rinsed"), ["1", "2", "cup", "brown", "lentils", "rinsed"]);
  });
  test("empty and punctuation-only text give no words", func() {
    eqTexts(Pantry.words(""), []);
    eqTexts(Pantry.words(" ,-/ "), []);
  });
});

suite("Pantry.singular", func() {
  test("plural rules", func() {
    let cases : [(Text, Text)] = [
      ("berries", "berry"), ("tomatoes", "tomato"), ("peaches", "peach"),
      ("dishes", "dish"), ("boxes", "box"), ("glasses", "glass"),
      ("eggs", "egg"), ("pies", "pie"),
    ];
    for ((i, o) in cases.vals()) expect.text(Pantry.singular(i)).equal(o);
  });
  test("already singular words stay", func() {
    for (w in ["glass", "gas", "egg", "rice", "oil", "", "a"].vals()) expect.text(Pantry.singular(w)).equal(w);
  });
});

suite("Pantry.cleanHave", func() {
  test("trims, drops blank, long and wordless entries", func() {
    let long = Text.join(Array.tabulate<Text>(101, func _ = "a").vals(), "");
    let r = Pantry.cleanHave(["  Eggs ", "", "   ", long, "!!!", "Olive Oil"]);
    expect.nat(r.size()).equal(2);
    eqTexts(r[0], ["egg"]);
    eqTexts(r[1], ["olive", "oil"]);
  });
  test("a 100 character entry is kept", func() {
    let e = Text.join(Array.tabulate<Text>(100, func _ = "a").vals(), "");
    expect.nat(Pantry.cleanHave([e]).size()).equal(1);
  });
  test("only the first 50 valid entries are used", func() {
    let have = Array.tabulate<Text>(51, func i = "item" # Nat.toText(i));
    let r = Pantry.cleanHave(have);
    expect.nat(r.size()).equal(50);
    eqTexts(r[49], ["item49"]);
  });
  test("wordless entries use up one of the 50 places", func() {
    let valid = Array.tabulate<Text>(50, func i = "item" # Nat.toText(i));
    let r = Pantry.cleanHave(Array.concat<Text>(["", "!!"], valid));
    expect.nat(r.size()).equal(49);
  });
});

suite("Pantry.lineMatches", func() {
  test("ignores case and plurals", func() {
    expect.bool(Pantry.lineMatches(["egg"], "2 Eggs")).isTrue();
  });
  test("words must be consecutive and in order", func() {
    expect.bool(Pantry.lineMatches(["olive", "oil"], "3 tbsp olive oil")).isTrue();
    expect.bool(Pantry.lineMatches(["olive", "oil"], "oil, olive")).isFalse();
    expect.bool(Pantry.lineMatches(["olive", "oil"], "olive and oil")).isFalse();
  });
  test("part of a word does not match", func() {
    expect.bool(Pantry.lineMatches(["egg"], "eggplant")).isFalse();
  });
  test("match at the end of the line", func() {
    expect.bool(Pantry.lineMatches(["olive", "oil"], "1 tbsp olive oil")).isTrue();
  });
  test("empty entry never matches", func() {
    expect.bool(Pantry.lineMatches([], "2 eggs")).isFalse();
    expect.bool(Pantry.lineMatches([], "")).isFalse();
  });
});

suite("Pantry.split", func() {
  test("splits lines in recipe order, as written", func() {
    let md = "# T\n\n## Ingredients\n- 2 Eggs\n- 1 cup Flour\n- 3 tbsp olive oil\n\n## Steps\n- eggs again\n";
    let r = Pantry.split(recipe(md), [["egg"], ["olive", "oil"]]);
    eqTexts(r.matched, ["2 Eggs", "3 tbsp olive oil"]);
    eqTexts(r.missing, ["1 cup Flour"]);
  });
  test("no entries means everything is missing", func() {
    let r = Pantry.split(recipe("## Ingredients\n- a\n- b"), []);
    eqTexts(r.matched, []);
    eqTexts(r.missing, ["a", "b"]);
  });
  test("no ingredients section gives two empty lists", func() {
    let r = Pantry.split(recipe("# T\n\n## Steps\n- eggs"), [["egg"]]);
    eqTexts(r.matched, []);
    eqTexts(r.missing, []);
  });
});
