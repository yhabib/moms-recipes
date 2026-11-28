import { describe, expect, it } from "vitest";
import { convertRecipeMarkdown, type UnitSystem } from "./convertUnits";

function line(text: string, system: UnitSystem): string {
  return convertRecipeMarkdown(`## Ingredients\n- ${text}`, system).split("\n")[1];
}

describe("convertRecipeMarkdown to metric", () => {
  it.each([
    ["1 cup milk, warm", "- 240 ml milk, warm"],
    ["2 tbsp oil", "- 30 ml oil"],
    ["1 tsp salt", "- 5 ml salt"],
    ["1 lb butter", "- 454 g butter"],
    ["4 oz cheese", "- 113 g cheese"],
    ["1 1/2 cups water", "- 360 ml water"],
    ["½ cup sugar", "- 120 ml sugar"],
    ["1½ tbsp honey", "- 23 ml honey"],
    ["2 Tablespoons oil", "- 30 ml oil"],
    ["3 TEASPOONS salt", "- 15 ml salt"],
    ["2 pounds beef", "- 907 g beef"],
    ["2 lbs beef", "- 907 g beef"],
    ["8 ounces cream", "- 227 g cream"],
    ["1 ounce nuts", "- 28 g nuts"],
    ["1,5 cups milk", "- 360 ml milk"],
    ["0,25 cup milk", "- 60 ml milk"],
    ["1/2 cup", "- 120 ml"],
    ["2cups flour", "- 480ml flour"],
  ])("%s", (input, out) => {
    expect(line(input, "metric")).toBe(out);
  });

  it("switches to kg and l at 1000", () => {
    expect(line("2.2 lb potatoes", "metric")).toBe("- 998 g potatoes");
    expect(line("3 lb potatoes", "metric")).toBe("- 1.33 kg potatoes");
    expect(line("4 cups water", "metric")).toBe("- 960 ml water");
    expect(line("5 cups water", "metric")).toBe("- 1.25 l water");
  });

  it("leaves metric units alone", () => {
    for (const t of ["200 g flour", "1 kg rice", "250 ml milk", "2 litres water", "3 Grams salt"]) {
      expect(line(t, "metric")).toBe(`- ${t}`);
    }
  });
});

describe("convertRecipeMarkdown to us", () => {
  it.each([
    ["250 g flour", "- 8.75 oz flour"],
    ["200g flour", "- 7oz flour"],
    ["100 grams sugar", "- 3.5 oz sugar"],
    ["500 ml milk", "- 2 cups milk"],
    ["240 ml milk", "- 1 cup milk"],
    ["2 millilitres vanilla", "- 0.33 tsp vanilla"],
    ["10 milliliters vanilla", "- 2 tsp vanilla"],
    ["30 ml oil", "- 2 tbsp oil"],
    ["1 l water", "- 4.25 cups water"],
    ["1 liter water", "- 4.25 cups water"],
    ["1,5 litres water", "- 6,25 cups water"],
    ["0.5 kilograms rice", "- 1 lb rice"],
    ["120 ML water", "- 0.5 cup water"],
    ["1/2 l water", "- 2 cups water"],
  ])("%s", (input, out) => {
    expect(line(input, "us")).toBe(out);
  });

  it("uses the 15 ml and 60 ml thresholds", () => {
    expect(line("14 ml oil", "us")).toBe("- 2.75 tsp oil");
    expect(line("15 ml oil", "us")).toBe("- 1 tbsp oil");
    expect(line("59 ml oil", "us")).toBe("- 4 tbsp oil");
    expect(line("60 ml oil", "us")).toBe("- 0.25 cup oil");
  });

  it("uses lb from 16 oz", () => {
    expect(line("440 g flour", "us")).toBe("- 16 oz flour");
    expect(line("454 g flour", "us")).toBe("- 1 lb flour");
    expect(line("1 kg flour", "us")).toBe("- 2.25 lb flour");
  });

  it("leaves US units alone", () => {
    for (const t of ["1 cup milk", "2 tbsp oil", "1 tsp salt", "4 oz cheese", "1 lb butter", "2 lbs beef"]) {
      expect(line(t, "us")).toBe(`- ${t}`);
    }
  });
});

describe("lines left as they are", () => {
  it.each([
    "1 large egg",
    "2 lemons",
    "3 garlic cloves",
    "2 eggs",
    "1 pinch salt",
    "2 cloves garlic",
    "4 pieces bread",
    "1 literary quote",
    "5 gallons water",
    "salt to taste",
  ])("%s", (t) => {
    expect(line(t, "metric")).toBe(`- ${t}`);
    expect(line(t, "us")).toBe(`- ${t}`);
  });
});

describe("document structure", () => {
  it("only changes the Ingredients section", () => {
    const md = "# Cake\n- 1 cup sugar\n## Ingredients:\n* 1 cup milk\n- 1 lb butter\nText 1 cup\n## Steps\n- 1 cup stir\n";
    expect(convertRecipeMarkdown(md, "metric")).toBe(
      "# Cake\n- 1 cup sugar\n## Ingredients:\n* 240 ml milk\n- 454 g butter\nText 1 cup\n## Steps\n- 1 cup stir\n",
    );
  });

  it("skips fenced code", () => {
    const md = "## Ingredients\n```\n- 1 cup milk\n```\n- 1 cup milk";
    expect(convertRecipeMarkdown(md, "metric")).toBe(
      "## Ingredients\n```\n- 1 cup milk\n```\n- 240 ml milk",
    );
  });

  it("keeps CRLF", () => {
    const md = "## Ingredients\r\n- 1 cup milk\r\n- 2 eggs\r\n";
    expect(convertRecipeMarkdown(md, "metric")).toBe(
      "## Ingredients\r\n- 240 ml milk\r\n- 2 eggs\r\n",
    );
  });

  it("converts only the first amount", () => {
    expect(line("1 cup milk (or 2 tbsp cream)", "metric")).toBe(
      "- 240 ml milk (or 2 tbsp cream)",
    );
  });
});
