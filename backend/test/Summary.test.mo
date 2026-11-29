import Text "mo:core/Text";
import Nat "mo:core/Nat";
import { test; suite; expect } "mo:test";
import Summary "../src/lib/Summary";
import Recipes "../src/lib/Recipes";

func rep(c : Text, n : Nat) : Text {
  var s = "";
  var i = 0;
  while (i < n) { s #= c; i += 1 };
  s;
};

func d(t : Text) : Text = Summary.description(t);

suite("Summary.description", func() {
  test("joins intro lines with single spaces", func() {
    expect.text(d("# Cake\n\nFirst line.\n\n  Second line.  \nThird.\n\n## Ingredients\n\n- eggs\n")).equal("First line. Second line. Third.");
  });

  test("skips the servings line", func() {
    expect.text(d("# Cake\n\nSweet.\n\n**Servings:** 4\n\nMore.\n\n## Ingredients\n")).equal("Sweet. More.");
    expect.text(d("# Cake\n\n**Servings:** 4\n\n## Ingredients\n")).equal("");
  });

  test("ignores text before the first heading", func() {
    expect.text(d("Preamble\n\n# Cake\n\nIntro.\n\n## Steps\n")).equal("Intro.");
  });

  test("ignores text after the first ## heading", func() {
    expect.text(d("# Cake\n\nIntro.\n\n## Steps\n\nMore text\n")).equal("Intro.");
  });

  test("no intro gives empty text", func() {
    expect.text(d("# Cake\n\n## Ingredients\n\n- eggs\n")).equal("");
    expect.text(d("# Cake")).equal("");
    expect.text(d("")).equal("");
  });

  test("no # heading gives empty text", func() {
    expect.text(d("Just text\n\n## Ingredients\n")).equal("");
    expect.text(d("Just text")).equal("");
  });

  test("handles CRLF line endings", func() {
    expect.text(d("# Cake\r\n\r\nOne.\r\nTwo.\r\n\r\n## Steps\r\n")).equal("One. Two.");
  });

  test("exactly 200 characters is kept whole", func() {
    let t = rep("a", 200);
    expect.text(d("# T\n\n" # t # "\n\n## S\n")).equal(t);
  });

  test("200 characters ending in a word with a space at 100 is kept whole", func() {
    let t = rep("a", 99) # " " # rep("b", 100);
    expect.nat(t.size()).equal(200);
    expect.text(d("# T\n\n" # t)).equal(t);
  });

  test("longer text is cut at the last space at or before 200", func() {
    let t = rep("a", 150) # " " # rep("b", 100);
    expect.text(d("# T\n\n" # t)).equal(rep("a", 150) # "…");
  });

  test("a space exactly at position 200 is the cut", func() {
    let t = rep("a", 200) # " " # rep("b", 10);
    expect.text(d("# T\n\n" # t)).equal(rep("a", 200) # "…");
  });

  test("a word ending exactly at 200 followed by more text", func() {
    let t = rep("a", 195) # " " # rep("b", 4) # " cc";
    expect.nat(t.size()).equal(203);
    expect.text(d("# T\n\n" # t)).equal(rep("a", 195) # " " # rep("b", 4) # "…");
  });

  test("long text without a space is cut at 200", func() {
    expect.text(d("# T\n\n" # rep("a", 300))).equal(rep("a", 200) # "…");
  });

  test("no trailing space before the ellipsis", func() {
    let t = rep("a", 190) # "   " # rep("b", 30);
    let r = d("# T\n\n" # t);
    expect.bool(Text.endsWith(r, #text " …")).isFalse();
    expect.text(r).equal(rep("a", 190) # "…");
  });

  test("multi-byte characters count as characters", func() {
    let t = rep("é", 200);
    expect.text(d("# T\n\n" # t)).equal(t);
    expect.text(d("# T\n\n" # t # "é")).equal(t # "…");
  });

  test("toMarkdown round-trips the description", func() {
    let r : Recipes.ValidRecipe = {
      name = "Cake";
      description = "A sweet cake.";
      servings = 4;
      ingredients = ["eggs", "flour"];
      steps = ["Mix", "Bake"];
      tags = [];
      prepMinutes = null;
      cookMinutes = null;
      difficulty = null;
    };
    expect.text(d(Recipes.toMarkdown(r))).equal("A sweet cake.");
    expect.text(d(Recipes.toMarkdown({ r with description = "" }))).equal("");
  });
});
