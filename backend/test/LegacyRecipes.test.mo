import List "mo:core/List";
import { test; suite; expect } "mo:test";
import LegacyRecipes "../src/lib/LegacyRecipes";
import Types "../src/types";

func md(servings : Text) : Text {
  "# Cake\n\n**Servings:** " # servings # "\n\n## Ingredients\n\n- 1 egg\n";
};

let v1 : [LegacyRecipes.RecipeV1] = [
  { id = "a"; title = "A"; markdown = md("4") },
  { id = "b"; title = "B"; markdown = md("12") },
  { id = "c"; title = "C"; markdown = "no servings here" },
];

suite("LegacyRecipes.parseServings", func() {
  test("reads N from the servings line", func() {
    expect.nat(LegacyRecipes.parseServings(md("4"))).equal(4);
    expect.nat(LegacyRecipes.parseServings(md("1"))).equal(1);
    expect.nat(LegacyRecipes.parseServings(md("120"))).equal(120);
  });
  test("missing line gives 1", func() {
    expect.nat(LegacyRecipes.parseServings("")).equal(1);
    expect.nat(LegacyRecipes.parseServings("# Cake\n\n- 1 egg\n")).equal(1);
  });
  test("non-number gives 1", func() {
    expect.nat(LegacyRecipes.parseServings(md("many"))).equal(1);
    expect.nat(LegacyRecipes.parseServings(md(""))).equal(1);
    expect.nat(LegacyRecipes.parseServings(md("-3"))).equal(1);
  });
  test("0 gives 1", func() {
    expect.nat(LegacyRecipes.parseServings(md("0"))).equal(1);
  });
  test("a later valid line is used when the first is not valid", func() {
    expect.nat(LegacyRecipes.parseServings(md("0") # md("6"))).equal(6);
    expect.nat(LegacyRecipes.parseServings(md("x") # md("3"))).equal(3);
  });
  test("the first valid line wins", func() {
    expect.nat(LegacyRecipes.parseServings(md("2") # md("6"))).equal(2);
  });
  test("a line that does not start with the label is ignored", func() {
    expect.nat(LegacyRecipes.parseServings("text **Servings:** 5\n")).equal(1);
  });
});

suite("LegacyRecipes.withServings", func() {
  test("copies fields and reads servings", func() {
    let out = List.toArray(LegacyRecipes.withServings(List.fromArray<LegacyRecipes.RecipeV1>(v1)));
    expect.nat(out.size()).equal(3);
    for (i in out.keys()) {
      expect.text(out[i].id).equal(v1[i].id);
      expect.text(out[i].title).equal(v1[i].title);
      expect.text(out[i].markdown).equal(v1[i].markdown);
    };
    expect.nat(out[0].servings).equal(4);
    expect.nat(out[1].servings).equal(12);
    expect.nat(out[2].servings).equal(1);
  });
  test("empty list gives empty list", func() {
    expect.bool(List.isEmpty(LegacyRecipes.withServings(List.empty<LegacyRecipes.RecipeV1>()))).isTrue();
  });
});

suite("LegacyRecipes.withTags", func() {
  test("copies fields and adds empty tags", func() {
    let input : [LegacyRecipes.RecipeV2] = [
      { id = "a"; title = "A"; markdown = "m1"; servings = 3 },
      { id = "b"; title = "B"; markdown = "m2"; servings = 5 },
    ];
    let out = List.toArray(LegacyRecipes.withTags(List.fromArray<LegacyRecipes.RecipeV2>(input)));
    expect.nat(out.size()).equal(2);
    for (i in out.keys()) {
      expect.text(out[i].id).equal(input[i].id);
      expect.text(out[i].title).equal(input[i].title);
      expect.text(out[i].markdown).equal(input[i].markdown);
      expect.nat(out[i].servings).equal(input[i].servings);
      expect.nat(out[i].tags.size()).equal(0);
    };
  });
  test("empty list gives empty list", func() {
    expect.bool(List.isEmpty(LegacyRecipes.withTags(List.empty<LegacyRecipes.RecipeV2>()))).isTrue();
  });
});

suite("LegacyRecipes.withDetails", func() {
  test("copies fields and adds null details", func() {
    let input : [LegacyRecipes.RecipeV3] = [
      { id = "a"; title = "A"; markdown = "m1"; servings = 3; tags = [] },
      { id = "b"; title = "B"; markdown = "m2"; servings = 5; tags = ["x"] },
    ];
    let out = List.toArray(LegacyRecipes.withDetails(List.fromArray<LegacyRecipes.RecipeV3>(input)));
    expect.nat(out.size()).equal(2);
    for (i in out.keys()) {
      expect.text(out[i].id).equal(input[i].id);
      expect.text(out[i].title).equal(input[i].title);
      expect.text(out[i].markdown).equal(input[i].markdown);
      expect.nat(out[i].servings).equal(input[i].servings);
      expect.bool(out[i].tags == input[i].tags).isTrue();
      expect.bool(out[i].prepMinutes == null).isTrue();
      expect.bool(out[i].cookMinutes == null).isTrue();
      expect.bool(out[i].difficulty == null).isTrue();
    };
  });
  test("empty list gives empty list", func() {
    expect.bool(List.isEmpty(LegacyRecipes.withDetails(List.empty<LegacyRecipes.RecipeV3>()))).isTrue();
  });
});

suite("LegacyRecipes.withAuthor", func() {
  test("copies fields and adds null author", func() {
    let input : [LegacyRecipes.RecipeV4] = [
      { id = "a"; title = "A"; markdown = "m1"; servings = 3; tags = ["x"]; prepMinutes = ?5; cookMinutes = null; difficulty = ?#hard },
      { id = "b"; title = "B"; markdown = "m2"; servings = 5; tags = []; prepMinutes = null; cookMinutes = ?0; difficulty = null },
    ];
    let out = List.toArray(LegacyRecipes.withAuthor(List.fromArray<LegacyRecipes.RecipeV4>(input)));
    expect.nat(out.size()).equal(2);
    for (i in out.keys()) {
      expect.text(out[i].id).equal(input[i].id);
      expect.text(out[i].title).equal(input[i].title);
      expect.text(out[i].markdown).equal(input[i].markdown);
      expect.nat(out[i].servings).equal(input[i].servings);
      expect.bool(out[i].tags == input[i].tags).isTrue();
      expect.bool(out[i].prepMinutes == input[i].prepMinutes).isTrue();
      expect.bool(out[i].cookMinutes == input[i].cookMinutes).isTrue();
      expect.bool(out[i].difficulty == input[i].difficulty).isTrue();
      expect.bool(out[i].author == null).isTrue();
    };
  });
  test("empty list gives empty list", func() {
    expect.bool(List.isEmpty(LegacyRecipes.withAuthor(List.empty<LegacyRecipes.RecipeV4>()))).isTrue();
  });
});

suite("LegacyRecipes full chain", func() {
  test("V1 recipes become current recipes with defaults", func() {
    let out : [Types.Recipe] = List.toArray(
      LegacyRecipes.withAuthor(LegacyRecipes.withDetails(LegacyRecipes.withTags(LegacyRecipes.withServings(List.fromArray<LegacyRecipes.RecipeV1>(v1)))))
    );
    expect.nat(out.size()).equal(3);
    let servings = [4, 12, 1];
    for (i in out.keys()) {
      expect.text(out[i].id).equal(v1[i].id);
      expect.text(out[i].title).equal(v1[i].title);
      expect.text(out[i].markdown).equal(v1[i].markdown);
      expect.nat(out[i].servings).equal(servings[i]);
      expect.nat(out[i].tags.size()).equal(0);
      expect.bool(out[i].prepMinutes == null).isTrue();
      expect.bool(out[i].cookMinutes == null).isTrue();
      expect.bool(out[i].difficulty == null).isTrue();
      expect.bool(out[i].author == null).isTrue();
    };
  });
  test("empty V1 list gives empty list", func() {
    expect.bool(List.isEmpty(LegacyRecipes.withAuthor(LegacyRecipes.withDetails(LegacyRecipes.withTags(LegacyRecipes.withServings(List.empty<LegacyRecipes.RecipeV1>())))))).isTrue();
  });
});
