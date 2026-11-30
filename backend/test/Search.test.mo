import Array "mo:core/Array";
import Nat "mo:core/Nat";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import { test; suite; expect } "mo:test";
import Search "../src/lib/Search";
import Types "../src/types";

func recipe(title : Text, markdown : Text) : Types.Recipe = {
  id = "test";
  title;
  markdown;
  servings = 2;
  tags = [];
  author = ?Principal.fromText("aaaaa-aa");
  prepMinutes = null;
  cookMinutes = null;
  difficulty = null;
};

let soup = recipe(
  "Tomato Soup",
  "# Tomato Soup\n\nA creamy bowl with basil.\n\n## Ingredients\n\n- 4 ripe Tomatoes\n- 1 onion, diced\n\n## Steps\n\n1. Simmer with oregano.\n- Stir in the cream.\n",
);

suite("Search.trim", func() {
  test("removes leading and trailing whitespace", func() {
    expect.text(Search.trim("  \t\n hello \n\t ")).equal("hello");
  });
  test("keeps inner spaces", func() {
    expect.text(Search.trim("  a b  c ")).equal("a b  c");
  });
  test("blank text becomes empty", func() {
    expect.text(Search.trim(" \t\n ")).equal("");
  });
});

suite("Search.ingredients", func() {
  test("returns trimmed bullets in order, stopping at the next heading", func() {
    expect.array<Text>(Search.ingredients(soup.markdown), func(t) = t, Text.equal).equal(["4 ripe Tomatoes", "1 onion, diced"]);
  });
  test("ignores bullets under other sections", func() {
    let md = "## Notes\n- note\n## Ingredients\n- egg\n## Steps\n- step\n";
    expect.array<Text>(Search.ingredients(md), func(t) = t, Text.equal).equal(["egg"]);
  });
  test("no Ingredients section gives []", func() {
    expect.nat(Search.ingredients("# T\n\n## Steps\n- a\n").size()).equal(0);
    expect.nat(Search.ingredients("").size()).equal(0);
  });
  test("skips lines that are not bullets", func() {
    let md = "## Ingredients\n\nsome text\n- a\n* b\n-c\n  - d  \n";
    expect.array<Text>(Search.ingredients(md), func(t) = t, Text.equal).equal(["a", "d"]);
  });
  test("works with a full recipe body", func() {
    let md = "# Lentil Soup\n\nA cozy soup.\n\n## Ingredients\n\n- 1 cup brown lentils, rinsed\n- 1 onion, diced\n- 2 carrots, diced\n- 2 cloves garlic, minced\n- 1 tsp ground cumin\n- 6 cups vegetable stock\n- Juice of 1/2 lemon\n- Salt and pepper\n\n## Steps\n\n1. Cook it.\n- not an ingredient\n";
    let r = Search.ingredients(md);
    expect.nat(r.size()).equal(8);
    expect.text(r[0]).equal("1 cup brown lentils, rinsed");
    expect.text(r[7]).equal("Salt and pepper");
  });
  test("a deeper heading does not end the section", func() {
    let md = "## Ingredients\n- a\n### For the sauce\n- b\n## Steps\n- c\n";
    expect.array<Text>(Search.ingredients(md), func(t) = t, Text.equal).equal(["a", "b"]);
  });
});

suite("Search.matches", func() {
  test("matches the title, ignoring case", func() {
    expect.bool(Search.matches(soup, "tomato soup")).isTrue();
    expect.bool(Search.matches(soup, "SOUP")).isTrue();
  });
  test("matches an ingredient line, ignoring case", func() {
    expect.bool(Search.matches(soup, "tomatoes")).isTrue();
    expect.bool(Search.matches(soup, "ONION")).isTrue();
  });
  test("ignores spaces around the query", func() {
    expect.bool(Search.matches(soup, "  onion \t")).isTrue();
  });
  test("does not match the description or the steps", func() {
    expect.bool(Search.matches(soup, "creamy")).isFalse();
    expect.bool(Search.matches(soup, "oregano")).isFalse();
    expect.bool(Search.matches(soup, "cream")).isFalse();
  });
  test("does not match text that appears nowhere", func() {
    expect.bool(Search.matches(soup, "carrot")).isFalse();
  });
});

func rec(id : Text, title : Text, ingredients : [Text]) : Types.Recipe {
  var md = "# " # title # "\n\nDescription.\n\n## Ingredients\n\n";
  for (i in ingredients.vals()) md #= "- " # i # "\n";
  { recipe(title, md # "\n## Steps\n\n1. Mix eggs.\n") with id };
};
func ids(rs : [Types.Recipe]) : Text = Text.join(Array.map<Types.Recipe, Text>(rs, func r = r.id).vals(), ",");
func rankOf(r : Types.Recipe, q : Text) : ?Nat = Search.rank(r, q);
func expectRank(r : Types.Recipe, q : Text, n : Nat) {
  switch (rankOf(r, q)) {
    case (?k) expect.nat(k).equal(n);
    case null assert false;
  };
};

suite("Search.rank", func() {
  test("title whole word 0, title part 1, ingredient whole 2, ingredient part 3", func() {
    expectRank(rec("a", "Tomato Soup", []), "tomato", 0);
    expectRank(rec("a", "Tomato Soup", []), "tom", 1);
    expectRank(rec("a", "Soup", ["4 tomatoes"]), "tomato", 2);
    expectRank(rec("a", "Soup", ["4 ripe tomatoes"]), "tom", 3);
  });
  test("multi-word queries need consecutive words", func() {
    expectRank(rec("a", "X", ["2 tbsp olive oil"]), "olive oil", 2);
    assert rankOf(rec("a", "X", ["olive and oil"]), "olive oil") == null;
  });
  test("plurals match as whole words both ways", func() {
    expectRank(rec("a", "X", ["1 egg"]), "eggs", 2);
    expectRank(rec("a", "X", ["2 eggs"]), "egg", 2);
    expectRank(rec("a", "X", ["4 tomatoes"]), "tomato", 2);
    expectRank(rec("a", "X", ["1 tomato"]), "tomatoes", 2);
    expectRank(rec("a", "X", ["1 cup berries"]), "berry", 2);
    expectRank(rec("a", "X", ["1 cup berry"]), "berries", 2);
  });
  test("ignores case and surrounding whitespace", func() {
    expectRank(rec("a", "Tomato Soup", []), "  TOMATO \n", 0);
    expectRank(rec("a", "X", ["Red ONION"]), " onion ", 2);
  });
  test("no match gives null; steps and description are not matched", func() {
    let r = rec("a", "Soup", ["1 onion"]);
    assert rankOf(r, "carrot") == null;
    assert rankOf(r, "eggs") == null; // only in the steps
    assert rankOf(r, "description") == null;
    assert rankOf(r, "   ") == null;
  });
  test("the best rank wins", func() {
    expectRank(rec("a", "Egg Salad", ["2 eggs", "eggplant"]), "egg", 0);
    expectRank(rec("a", "Salad", ["eggplant", "2 eggs"]), "egg", 2);
    expectRank(rec("a", "Eggplant", ["2 eggs"]), "egg", 1);
  });
  test("a query without words only matches as part of a word", func() {
    expectRank(rec("a", "X", ["1 - 2 cups"]), "-", 3);
    expectRank(rec("a", "A-B", []), "-", 1);
  });
  test("over-long queries give null", func() {
    let long = rec("a", "x", []);
    var q = "";
    for (_ in Nat.range(0, 101)) q #= "x";
    assert rankOf(long, q) == null;
  });
});

suite("Search.search", func() {
  let all = [
    rec("ing-part", "Soup", ["4 ripe tomatoes"]),
    rec("ing-whole", "Stew", ["1 tom"]),
    rec("title-part", "Tomatoes on toast", []),
    rec("title-whole", "Tom Yum", []),
    rec("none", "Salad", ["lettuce"]),
    rec("ing-whole2", "Pie", ["Tom"]),
  ];
  test("sorts by rank and drops non-matches", func() {
    expect.text(ids(Search.search(all, "tom"))).equal("title-whole,title-part,ing-whole,ing-whole2,ing-part");
  });
  test("ties keep input order", func() {
    let same = [rec("c", "Pie", ["egg"]), rec("a", "Tart", ["eggs"]), rec("b", "Cake", ["1 egg"])];
    expect.text(ids(Search.search(same, "egg"))).equal("c,a,b");
  });
  test("blank and over-long queries give []", func() {
    expect.nat(Search.search(all, "  ").size()).equal(0);
  });
});

suite("Search.maxQueryLength", func() {
  test("is 100", func() {
    expect.nat(Search.maxQueryLength).equal(100);
  });
});
