import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Text "mo:core/Text";
import { test; suite; expect } "mo:test";
import Recipes "../src/lib/Recipes";
import Types "../src/types";

let alice = Principal.fromText("aaaaa-aa");
let bob = Principal.fromText("un4fu-tqaaa-aaaab-qadjq-cai");
let anon = Principal.fromText("2vxsx-fae");

func rep(t : Text, n : Nat) : Text {
  var s = "";
  var i = 0;
  while (i < n) { s #= t; i += 1 };
  s;
};

func valid() : Types.NewRecipe = {
  name = "Pancakes";
  description = "Fluffy";
  servings = 4;
  ingredients = ["flour", "milk"];
  steps = ["mix", "fry"];
  tags = ?["breakfast"];
  prepMinutes = ?10;
  cookMinutes = ?20;
  difficulty = ?#easy;
  photo = null;
};

func expectErr(r : Result.Result<Recipes.ValidRecipe, Text>, msg : Text) {
  switch (r) {
    case (#err(e)) expect.text(e).equal(msg);
    case (#ok _) expect.bool(false).isTrue(); // expected #err
  };
};

func expectIsErr(input : Types.NewRecipe) {
  switch (Recipes.validate(input)) {
    case (#err(e)) expect.bool(e != "").isTrue();
    case (#ok _) expect.bool(false).isTrue();
  };
};

func ok(input : Types.NewRecipe) : Recipes.ValidRecipe {
  switch (Recipes.validate(input)) {
    case (#ok r) r;
    case (#err e) { expect.text(e).equal("<ok>"); loop {} };
  };
};

func tagsOf(tags : ?[Text]) : [Text] = ok({ valid() with tags }).tags;

func photo(contentType : Text, size : Nat) : ?Types.Photo {
  ?{ contentType; data = Blob.fromArray(Array.tabulate<Nat8>(size, func _ = 1)) };
};

func recipeBy(author : ?Principal) : Types.Recipe = {
  id = "x";
  title = "X";
  markdown = "# X";
  servings = 1;
  tags = [];
  author;
  prepMinutes = null;
  cookMinutes = null;
  difficulty = null;
};

suite("Recipes.validate", func() {
  test("accepts valid input and trims text", func() {
    let r = ok({ valid() with name = "  Pancakes \n"; description = "\t Fluffy  " });
    expect.text(r.name).equal("Pancakes");
    expect.text(r.description).equal("Fluffy");
    expect.nat(r.servings).equal(4);
  });

  test("empty and blank name are errors", func() {
    expectErr(Recipes.validate({ valid() with name = "" }), "Name must not be empty");
    expectErr(Recipes.validate({ valid() with name = "  \n " }), "Name must not be empty");
  });

  test("name length edges", func() {
    expect.nat(ok({ valid() with name = rep("a", 100) }).name.size()).equal(100);
    expect.nat(ok({ valid() with name = " " # rep("a", 100) # " " }).name.size()).equal(100);
    expectErr(Recipes.validate({ valid() with name = rep("a", 101) }), "Name can be at most 100 characters");
  });

  test("description length edges", func() {
    expect.nat(ok({ valid() with description = rep("a", 500) }).description.size()).equal(500);
    expectErr(Recipes.validate({ valid() with description = rep("a", 501) }), "Description can be at most 500 characters");
    expect.text(ok({ valid() with description = "" }).description).equal("");
  });

  test("servings 0 is an error, 1 is fine", func() {
    expectErr(Recipes.validate({ valid() with servings = 0 }), "Servings must be at least 1");
    expect.nat(ok({ valid() with servings = 1 }).servings).equal(1);
  });

  test("ingredients and steps need a non-blank entry", func() {
    expectErr(Recipes.validate({ valid() with ingredients = [] }), "Ingredients must have at least one entry");
    expectErr(Recipes.validate({ valid() with ingredients = ["", "  "] }), "Ingredients must have at least one entry");
    expectErr(Recipes.validate({ valid() with steps = [] }), "Steps must have at least one entry");
    expectErr(Recipes.validate({ valid() with steps = [" ", "\n"] }), "Steps must have at least one entry");
  });

  test("blank lines are dropped, lines trimmed, order kept", func() {
    let r = ok({ valid() with ingredients = [" c ", "", "a", "  ", "b"]; steps = ["", " two ", "one"] });
    expect.array(r.ingredients, Text.toText, Text.equal).equal(["c", "a", "b"]);
    expect.array(r.steps, Text.toText, Text.equal).equal(["two", "one"]);
  });

  test("line count edges", func() {
    let hundred = Array.tabulate<Text>(100, func i = "i" # Nat.toText(i));
    expect.nat(ok({ valid() with ingredients = hundred }).ingredients.size()).equal(100);
    expect.nat(ok({ valid() with steps = hundred }).steps.size()).equal(100);
    let tooMany = Array.tabulate<Text>(101, func i = "i" # Nat.toText(i));
    expectErr(Recipes.validate({ valid() with ingredients = tooMany }), "Ingredients can have at most 100 entries");
    expectErr(Recipes.validate({ valid() with steps = tooMany }), "Steps can have at most 100 entries");
  });

  test("blank lines do not count towards 100", func() {
    let lines = Array.tabulate<Text>(150, func i = if (i % 3 == 0) "" else "x");
    expect.nat(ok({ valid() with ingredients = lines }).ingredients.size()).equal(100);
  });

  test("line length edges", func() {
    expect.nat(ok({ valid() with ingredients = [rep("a", 300)] }).ingredients[0].size()).equal(300);
    expect.nat(ok({ valid() with steps = [" " # rep("a", 300) # " "] }).steps[0].size()).equal(300);
    expectErr(Recipes.validate({ valid() with ingredients = [rep("a", 301)] }), "Ingredients entries can be at most 300 characters");
    expectErr(Recipes.validate({ valid() with steps = ["ok", rep("a", 301)] }), "Steps entries can be at most 300 characters");
  });

  test("minutes edges", func() {
    let r = ok({ valid() with prepMinutes = ?0; cookMinutes = ?1440 });
    assert r.prepMinutes == ?0;
    assert r.cookMinutes == ?1440;
    expectErr(Recipes.validate({ valid() with prepMinutes = ?1441 }), "Prep time can be at most 1440 minutes");
    expectErr(Recipes.validate({ valid() with cookMinutes = ?1441 }), "Cook time can be at most 1440 minutes");
  });

  test("optional fields may be null", func() {
    let r = ok({ valid() with tags = null; prepMinutes = null; cookMinutes = null; difficulty = null; photo = null });
    expect.nat(r.tags.size()).equal(0);
    assert r.prepMinutes == null;
    assert r.cookMinutes == null;
    assert r.difficulty == null;
  });

  test("difficulty is kept", func() {
    assert ok({ valid() with difficulty = ?#hard }).difficulty == ?#hard;
  });

  test("photo content types", func() {
    for (t in ["image/jpeg", "image/png", "image/webp"].values()) {
      ignore ok({ valid() with photo = photo(t, 10) });
    };
    expectErr(Recipes.validate({ valid() with photo = photo("image/gif", 10) }), "Photo must be a JPEG, PNG or WebP image");
    expectErr(Recipes.validate({ valid() with photo = photo("", 10) }), "Photo must be a JPEG, PNG or WebP image");
    expectErr(Recipes.validate({ valid() with photo = photo("IMAGE/PNG", 10) }), "Photo must be a JPEG, PNG or WebP image");
  });

  test("photo size edges", func() {
    expectErr(Recipes.validate({ valid() with photo = photo("image/png", 0) }), "Photo must not be empty");
    ignore ok({ valid() with photo = photo("image/png", 1) });
    ignore ok({ valid() with photo = photo("image/png", 1_048_576) });
    expectErr(Recipes.validate({ valid() with photo = photo("image/png", 1_048_577) }), "Photo can be at most 1 MB");
  });
});

suite("Recipes tag cleaning", func() {
  test("trims, lowercases and dedupes keeping first", func() {
    expect.array(tagsOf(?[" Soup ", "soup", "Quick"]), Text.toText, Text.equal).equal(["soup", "quick"]);
  });

  test("blank tags are dropped", func() {
    expect.array(tagsOf(?["", "  ", "a", "\t"]), Text.toText, Text.equal).equal(["a"]);
  });

  test("order is kept", func() {
    expect.array(tagsOf(?["c", "B", "a", "C"]), Text.toText, Text.equal).equal(["c", "b", "a"]);
  });

  test("empty list is fine", func() {
    expect.nat(tagsOf(?[]).size()).equal(0);
  });

  test("10 tags fine, 11 is an error", func() {
    let ten = Array.tabulate<Text>(10, func i = "t" # Nat.toText(i));
    expect.nat(tagsOf(?ten).size()).equal(10);
    let eleven = Array.tabulate<Text>(11, func i = "t" # Nat.toText(i));
    expectErr(Recipes.validate({ valid() with tags = ?eleven }), "Tags can have at most 10 entries");
  });

  test("duplicates count once towards the limit", func() {
    let base = Array.tabulate<Text>(10, func i = "t" # Nat.toText(i));
    let withDupes = Array.concat<Text>(base, [" T0 ", "t1", "", "T9  "]);
    expect.nat(tagsOf(?withDupes).size()).equal(10);
  });

  test("tag length edges", func() {
    expect.nat(tagsOf(?[rep("a", 30)])[0].size()).equal(30);
    expect.nat(tagsOf(?[" " # rep("a", 30) # " "])[0].size()).equal(30);
    expectErr(Recipes.validate({ valid() with tags = ?[rep("a", 31)] }), "Tags can be at most 30 characters");
  });
});

suite("Recipes.slugify", func() {
  test("README example", func() {
    expect.text(Recipes.slugify("Mom's Pancakes")).equal("mom-s-pancakes");
  });
  test("lowercases", func() {
    expect.text(Recipes.slugify("ABC xyz 09")).equal("abc-xyz-09");
  });
  test("runs of other characters become one dash", func() {
    expect.text(Recipes.slugify("a  --  b!!!c")).equal("a-b-c");
  });
  test("no leading or trailing dash", func() {
    expect.text(Recipes.slugify("  --Soup!! ")).equal("soup");
  });
  test("no ASCII letters or digits gives recipe", func() {
    expect.text(Recipes.slugify("")).equal("recipe");
    expect.text(Recipes.slugify("!!! ---")).equal("recipe");
    expect.text(Recipes.slugify("ケーキ")).equal("recipe");
  });
  test("non-ASCII letters act as separators", func() {
    expect.text(Recipes.slugify("Crème brûlée")).equal("cr-me-br-l-e");
  });
  test("edge characters of the ranges", func() {
    expect.text(Recipes.slugify("a z A Z 0 9")).equal("a-z-a-z-0-9");
    expect.text(Recipes.slugify("@[`{/:")).equal("recipe");
  });
});

suite("Recipes.uniqueId", func() {
  test("returns base when free", func() {
    expect.text(Recipes.uniqueId("cake", func _ = false)).equal("cake");
  });
  test("adds -2 when base is taken", func() {
    expect.text(Recipes.uniqueId("cake", func id = id == "cake")).equal("cake-2");
  });
  test("finds the first free suffix", func() {
    let taken = ["cake", "cake-2", "cake-3"];
    expect.text(Recipes.uniqueId("cake", func id = Array.find<Text>(taken, func t = t == id) != null)).equal("cake-4");
  });
  test("uses a gap in the suffixes", func() {
    let taken = ["cake", "cake-3"];
    expect.text(Recipes.uniqueId("cake", func id = Array.find<Text>(taken, func t = t == id) != null)).equal("cake-2");
  });
});

let expectedMd = "# Pancakes\n\nFluffy\n\n**Servings:** 4\n\n## Ingredients\n\n- flour\n- milk\n\n## Steps\n\n1. mix\n2. fry\n";

suite("Recipes.create", func() {
  func made(input : Types.NewRecipe, isTaken : Text -> Bool) : Types.Recipe {
    switch (Recipes.create(input, alice, isTaken)) {
      case (#ok r) r;
      case (#err e) { expect.text(e).equal("<ok>"); loop {} };
    };
  };

  test("builds all fields", func() {
    let r = made({ valid() with name = "  Mom's Pancakes " }, func _ = false);
    expect.text(r.id).equal("mom-s-pancakes");
    expect.text(r.title).equal("Mom's Pancakes");
    expect.nat(r.servings).equal(4);
    expect.array(r.tags, Text.toText, Text.equal).equal(["breakfast"]);
    assert r.prepMinutes == ?10;
    assert r.cookMinutes == ?20;
    assert r.difficulty == ?#easy;
    assert r.author == ?alice;
  });

  test("id is made unique with isTaken", func() {
    let r = made(valid(), func id = id == "pancakes" or id == "pancakes-2");
    expect.text(r.id).equal("pancakes-3");
  });

  test("markdown with description", func() {
    expect.text(made(valid(), func _ = false).markdown).equal(expectedMd);
  });

  test("markdown without description", func() {
    let r = made({ valid() with description = "  " }, func _ = false);
    expect.text(r.markdown).equal("# Pancakes\n\n**Servings:** 4\n\n## Ingredients\n\n- flour\n- milk\n\n## Steps\n\n1. mix\n2. fry\n");
  });

  test("markdown matches toMarkdown", func() {
    let r = made(valid(), func _ = false);
    expect.text(r.markdown).equal(Recipes.toMarkdown(ok(valid())));
  });

  test("cleaned input is used", func() {
    let r = made({ valid() with tags = ?[" A ", "a", "B"]; ingredients = [" x ", ""]; steps = ["", "y"] }, func _ = false);
    expect.array(r.tags, Text.toText, Text.equal).equal(["a", "b"]);
    expect.text(r.markdown).equal("# Pancakes\n\nFluffy\n\n**Servings:** 4\n\n## Ingredients\n\n- x\n\n## Steps\n\n1. y\n");
  });

  test("invalid input is the validate error", func() {
    switch (Recipes.create({ valid() with servings = 0 }, alice, func _ = false)) {
      case (#err e) expect.text(e).equal("Servings must be at least 1");
      case (#ok _) expect.bool(false).isTrue();
    };
  });
});

suite("Recipes.update", func() {
  let old : Types.Recipe = {
    id = "old-id";
    title = "Old";
    markdown = "# Old";
    servings = 1;
    tags = ["old"];
    author = ?bob;
    prepMinutes = ?1;
    cookMinutes = ?2;
    difficulty = ?#hard;
  };

  test("keeps id and author, rebuilds the rest", func() {
    switch (Recipes.update(old, valid())) {
      case (#ok r) {
        expect.text(r.id).equal("old-id");
        assert r.author == ?bob;
        expect.text(r.title).equal("Pancakes");
        expect.text(r.markdown).equal(expectedMd);
        expect.nat(r.servings).equal(4);
        expect.array(r.tags, Text.toText, Text.equal).equal(["breakfast"]);
        assert r.prepMinutes == ?10;
        assert r.cookMinutes == ?20;
        assert r.difficulty == ?#easy;
      };
      case (#err _) expect.bool(false).isTrue();
    };
  });

  test("null optional fields replace the old ones", func() {
    switch (Recipes.update(old, { valid() with tags = null; prepMinutes = null; cookMinutes = null; difficulty = null })) {
      case (#ok r) {
        expect.nat(r.tags.size()).equal(0);
        assert r.prepMinutes == null;
        assert r.cookMinutes == null;
        assert r.difficulty == null;
      };
      case (#err _) expect.bool(false).isTrue();
    };
  });

  test("invalid input returns the same error as validate", func() {
    let bad = { valid() with name = " " };
    switch (Recipes.update(old, bad), Recipes.validate(bad)) {
      case (#err a, #err b) expect.text(a).equal(b);
      case _ expect.bool(false).isTrue();
    };
  });
});

suite("Recipes.checkEditor", func() {
  func isErr(r : Result.Result<(), Text>) : Bool = switch r { case (#err e) e == Recipes.notAuthorMessage; case _ false };

  test("author may edit", func() {
    assert Recipes.checkEditor(recipeBy(?alice), alice) == #ok;
  });
  test("another principal may not", func() {
    expect.bool(isErr(Recipes.checkEditor(recipeBy(?alice), bob))).isTrue();
  });
  test("anonymous may not", func() {
    expect.bool(isErr(Recipes.checkEditor(recipeBy(?alice), anon))).isTrue();
  });
  test("anonymous may not even if stored as author", func() {
    expect.bool(isErr(Recipes.checkEditor(recipeBy(?anon), anon))).isTrue();
  });
  test("recipe without author is never editable", func() {
    expect.bool(isErr(Recipes.checkEditor(recipeBy(null), alice))).isTrue();
    expect.bool(isErr(Recipes.checkEditor(recipeBy(null), anon))).isTrue();
  });
  test("message text", func() {
    expect.text(Recipes.notAuthorMessage).equal("Only the recipe's author can change it");
  });
});
