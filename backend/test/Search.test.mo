import Text "mo:core/Text";
import Principal "mo:core/Principal";
import { test; suite; expect } "mo:test";
import Search "../src/lib/Search";
import Types "../src/types";
import PlaceholderRecipes "../src/lib/PlaceholderRecipes";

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
  test("works with the first placeholder recipe", func() {
    let r = Search.ingredients(PlaceholderRecipes.all[0].markdown);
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

suite("Search.maxQueryLength", func() {
  test("is 100", func() {
    expect.nat(Search.maxQueryLength).equal(100);
  });
});
