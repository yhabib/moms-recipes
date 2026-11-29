import { describe, expect, it } from "vitest";
import { parseIngredient } from "./parseIngredient";

type Row = [
  string,
  number | null,
  number | null,
  string | null,
  string,
  string | null,
];

function expectParsed(input: string, row: Row) {
  const [, amount, amountMax, unit, name, note] = row;
  const got = parseIngredient(input);
  expect(got.unit).toBe(unit);
  expect(got.name).toBe(name);
  expect(got.note).toBe(note);
  if (amount === null) expect(got.amount).toBeNull();
  else expect(got.amount).toBeCloseTo(amount, 6);
  if (amountMax === null) expect(got.amountMax).toBeNull();
  else expect(got.amountMax).toBeCloseTo(amountMax, 6);
}

describe("parseIngredient examples", () => {
  it.each<Row>([
    ["2 1/2 cups flour, sifted", 2.5, null, "cup", "flour", "sifted"],
    ["1/2 tsp salt", 0.5, null, "tsp", "salt", null],
    ["½ cup sugar", 0.5, null, "cup", "sugar", null],
    ["1½ tbsp olive oil", 1.5, null, "tbsp", "olive oil", null],
    ["2-3 cloves garlic, minced", 2, 3, "clove", "garlic", "minced"],
    ["2 to 3 tbsp water", 2, 3, "tbsp", "water", null],
    ["200g butter (softened)", 200, null, "g", "butter", "softened"],
    ["1,5 l milk", 1.5, null, "l", "milk", null],
    ["3 eggs", 3, null, null, "eggs", null],
    ["1 cup of milk", 1, null, "cup", "milk", null],
    [
      "salt and pepper to taste",
      null,
      null,
      null,
      "salt and pepper to taste",
      null,
    ],
    ["pinch of salt", null, null, "pinch", "salt", null],
    ["- 2 Tbsp. honey", 2, null, "tbsp", "honey", null],
  ])("%s", (input, ...rest) => {
    expectParsed(input, [input, ...rest]);
  });
});

describe("amounts", () => {
  it.each<[string, number]>([
    ["3 eggs", 3],
    ["1.5 cups flour", 1.5],
    ["1,5 cups flour", 1.5],
    ["0.25 tsp salt", 0.25],
    ["1/2 cup flour", 0.5],
    ["3/4 cup flour", 0.75],
    ["1/3 cup flour", 1 / 3],
    ["2 1/2 cups flour", 2.5],
    ["1 1/3 cups flour", 1 + 1 / 3],
    ["1⁄2 cup flour", 0.5],
    ["2 1⁄4 cups flour", 2.25],
  ])("%s -> %d", (input, amount) => {
    const got = parseIngredient(input);
    expect(got.amount).toBeCloseTo(amount, 6);
    expect(got.amountMax).toBeNull();
  });

  it.each<[string, number]>([
    ["½", 1 / 2],
    ["¼", 1 / 4],
    ["¾", 3 / 4],
    ["⅓", 1 / 3],
    ["⅔", 2 / 3],
    ["⅛", 1 / 8],
    ["⅜", 3 / 8],
    ["⅝", 5 / 8],
    ["⅞", 7 / 8],
    ["⅕", 1 / 5],
    ["⅖", 2 / 5],
    ["⅗", 3 / 5],
    ["⅘", 4 / 5],
    ["⅙", 1 / 6],
    ["⅚", 5 / 6],
  ])("unicode fraction %s", (ch, value) => {
    expect(parseIngredient(`${ch} cup sugar`).amount).toBeCloseTo(value, 6);
    expect(parseIngredient(`1${ch} cup sugar`).amount).toBeCloseTo(
      1 + value,
      6,
    );
    expect(parseIngredient(`1 ${ch} cup sugar`).amount).toBeCloseTo(
      1 + value,
      6,
    );
    const got = parseIngredient(`1${ch} cup sugar`);
    expect(got.unit).toBe("cup");
    expect(got.name).toBe("sugar");
  });

  it.each(["1/0 cup flour", "2 1/0 cups flour", "0/0 tsp salt"])(
    "zero denominator is not an amount: %s",
    (input) => {
      const got = parseIngredient(input);
      expect(got.amount).toBeNull();
      expect(got.amountMax).toBeNull();
      expect(got.unit).toBeNull();
      expect(got.name).toBe(input);
    },
  );
});

describe("ranges", () => {
  it.each<[string, number, number, string | null, string]>([
    ["2-3 cloves garlic", 2, 3, "clove", "garlic"],
    ["2 - 3 cloves garlic", 2, 3, "clove", "garlic"],
    ["2 – 3 cloves garlic", 2, 3, "clove", "garlic"],
    ["2–3 cloves garlic", 2, 3, "clove", "garlic"],
    ["2 to 3 cloves garlic", 2, 3, "clove", "garlic"],
    ["2 TO 3 cloves garlic", 2, 3, "clove", "garlic"],
    ["2 or 3 cloves garlic", 2, 3, "clove", "garlic"],
    ["1/2-1 cup flour", 0.5, 1, "cup", "flour"],
    ["½ - 1 cup flour", 0.5, 1, "cup", "flour"],
    ["1 1/2 to 2 1/2 cups flour", 1.5, 2.5, "cup", "flour"],
    ["1.5-2.5 kg potatoes", 1.5, 2.5, "kg", "potatoes"],
    ["2-3 eggs", 2, 3, null, "eggs"],
  ])("%s", (input, amount, max, unit, name) => {
    const got = parseIngredient(input);
    expect(got.amount).toBeCloseTo(amount, 6);
    expect(got.amountMax).toBeCloseTo(max, 6);
    expect(got.unit).toBe(unit);
    expect(got.name).toBe(name);
  });

  it("ignores a range whose upper end is invalid", () => {
    const got = parseIngredient("2 to 1/0 cups flour");
    expect(got.amount).toBe(2);
    expect(got.amountMax).toBeNull();
  });

  it("does not treat 'or' without a number as a range", () => {
    const got = parseIngredient("2 or more eggs");
    expect(got.amount).toBe(2);
    expect(got.amountMax).toBeNull();
    expect(got.name).toBe("or more eggs");
  });
});

describe("units", () => {
  const table: Record<string, string[]> = {
    tsp: ["tsp", "tsp.", "TSP", "teaspoon", "teaspoons", "t"],
    tbsp: ["tbsp", "Tbsp.", "tbs", "tablespoon", "Tablespoons", "T"],
    cup: ["cup", "cups", "Cup", "c", "c."],
    ml: ["ml", "mL", "millilitre", "millilitres", "milliliter", "milliliters"],
    l: ["l", "L", "litre", "litres", "liter", "liters"],
    g: ["g", "gram", "grams"],
    kg: ["kg", "kilogram", "kilograms"],
    oz: ["oz", "oz.", "ounce", "ounces"],
    "fl oz": [
      "fl oz",
      "fl. oz.",
      "fl.oz.",
      "FL OZ",
      "fluid ounce",
      "fluid ounces",
    ],
    lb: ["lb", "lbs", "lb.", "pound", "pounds"],
    pint: ["pint", "pints"],
    quart: ["quart", "quarts"],
    gallon: ["gallon", "gallons"],
    pinch: ["pinch", "pinches"],
    dash: ["dash", "dashes"],
    clove: ["clove", "cloves"],
    can: ["can", "cans"],
    slice: ["slice", "slices"],
    piece: ["piece", "pieces"],
    bunch: ["bunch", "bunches"],
    sprig: ["sprig", "sprigs"],
    handful: ["handful", "handfuls"],
    stick: ["stick", "sticks"],
    package: ["package", "packages", "pkg", "pkg."],
  };
  const rows = Object.entries(table).flatMap(([canonical, aliases]) =>
    aliases.map((alias) => [canonical, alias] as const),
  );

  it.each(rows)("%s via '%s'", (canonical, alias) => {
    const got = parseIngredient(`2 ${alias} stuff`);
    expect(got.amount).toBe(2);
    expect(got.unit).toBe(canonical);
    expect(got.name).toBe("stuff");
  });

  it("is case sensitive only for T versus t", () => {
    expect(parseIngredient("1 T oil").unit).toBe("tbsp");
    expect(parseIngredient("1 t oil").unit).toBe("tsp");
  });

  it.each<[string, number, string, string]>([
    ["200g butter", 200, "g", "butter"],
    ["1.5kg potatoes", 1.5, "kg", "potatoes"],
    ["250ml cream", 250, "ml", "cream"],
    ["1,5l milk", 1.5, "l", "milk"],
    ["2T oil", 2, "tbsp", "oil"],
    ["1t salt", 1, "tsp", "salt"],
    ["1/2tsp salt", 0.5, "tsp", "salt"],
    ["1½c flour", 1.5, "cup", "flour"],
    ["500 g flour", 500, "g", "flour"],
  ])("attached unit: %s", (input, amount, unit, name) => {
    const got = parseIngredient(input);
    expect(got.amount).toBeCloseTo(amount, 6);
    expect(got.unit).toBe(unit);
    expect(got.name).toBe(name);
  });

  it.each([
    "2 tomatoes",
    "1 carrot",
    "3 limes",
    "2 garlic cloves",
    "2 turnips",
    "1 cherry",
    "4 gherkins",
    "2 teabags",
  ])("name starting with a unit letter has no unit: %s", (input) => {
    const got = parseIngredient(input);
    expect(got.unit).toBeNull();
    expect(got.name).toBe(input.replace(/^\d+ /, ""));
  });

  it("drops 'of' after the unit only", () => {
    expect(parseIngredient("2 cans of tomatoes").name).toBe("tomatoes");
    expect(parseIngredient("2 cans Of tomatoes").name).toBe("tomatoes");
    expect(parseIngredient("2 office chairs").name).toBe("office chairs");
    expect(parseIngredient("2 eggs of chicken").name).toBe("eggs of chicken");
  });

  it("keeps a unit with nothing after it", () => {
    const got = parseIngredient("2 cups");
    expect(got.unit).toBe("cup");
    expect(got.name).toBe("");
  });

  it.each<[string, string | null, string]>([
    ["dash of pepper", "dash", "pepper"],
    ["Pinch salt", "pinch", "salt"],
    ["handful of basil", "handful", "basil"],
    ["pinch", null, "pinch"],
    ["t shirt", null, "t shirt"],
    ["g string", null, "g string"],
  ])("no amount: %s", (input, unit, name) => {
    const got = parseIngredient(input);
    expect(got.amount).toBeNull();
    expect(got.amountMax).toBeNull();
    expect(got.unit).toBe(unit);
    expect(got.name).toBe(name);
  });
});

describe("notes", () => {
  it.each<[string, string, string | null]>([
    ["2 cups flour, sifted", "flour", "sifted"],
    ["2 cups flour,sifted", "flour", "sifted"],
    ["2 cups flour, sifted, then chilled", "flour", "sifted, then chilled"],
    ["2 cups flour (sifted)", "flour", "sifted"],
    ["2 cups flour (sifted), chilled", "flour", "sifted, chilled"],
    ["2 cups flour, chilled (very)", "flour", "chilled (very)"],
    ["2 cups flour,", "flour", null],
    ["2 cups flour ()", "flour", null],
    ["2 cups flour", "flour", null],
    ["salt, to taste", "salt", "to taste"],
    ["butter (softened)", "butter", "softened"],
  ])("%s", (input, name, note) => {
    const got = parseIngredient(input);
    expect(got.name).toBe(name);
    expect(got.note).toBe(note);
  });

  it("keeps a mid-line parenthesis in the name", () => {
    const got = parseIngredient("1 (14 oz) can tomatoes");
    expect(got.amount).toBe(1);
    expect(got.name).toBe("(14 oz) can tomatoes");
    expect(got.note).toBeNull();
  });
});

describe("whitespace, markers and degenerate input", () => {
  it.each(["", " ", "   ", "\t\n "])("empty input %j", (input) => {
    expect(parseIngredient(input)).toEqual({
      amount: null,
      amountMax: null,
      unit: null,
      name: "",
      note: null,
    });
  });

  it.each([
    "  2   1/2   cups    flour ,  sifted  ",
    "2\t1/2\tcups\nflour,\tsifted",
    "- 2 1/2 cups flour, sifted",
    "* 2 1/2 cups flour, sifted",
    "-   2 1/2 cups flour, sifted",
  ])("normalises %j", (input) => {
    expect(parseIngredient(input)).toEqual({
      amount: 2.5,
      amountMax: null,
      unit: "cup",
      name: "flour",
      note: "sifted",
    });
  });

  it("only strips list markers followed by a space", () => {
    expect(parseIngredient("-2 eggs").name).not.toBe("");
    expect(parseIngredient("*bold* salt").name).toBe("*bold* salt");
  });

  it.each(["???", "to taste", "...", "(optional)", "½½", "-", "*"])(
    "never throws on %j",
    (input) => {
      expect(() => parseIngredient(input)).not.toThrow();
    },
  );

  it("returns the text as the name when there is no amount, applying notes", () => {
    expect(parseIngredient("fresh basil, torn")).toEqual({
      amount: null,
      amountMax: null,
      unit: null,
      name: "fresh basil",
      note: "torn",
    });
  });
});
