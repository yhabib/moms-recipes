/**
 * Pure helpers for converting ingredient amounts in a recipe's Markdown
 * between metric and US units. No React, backend or storage dependencies.
 */
import {
  AMOUNT_PATTERN,
  formatAmount,
  mapIngredientLines,
  parseAmount,
} from "./scaleIngredients";

export type UnitSystem = "metric" | "us";

type Unit = "g" | "kg" | "ml" | "l" | "cup" | "tbsp" | "tsp" | "oz" | "lb";

const UNIT_SPELLINGS: Record<string, Unit> = {
  g: "g", gram: "g", grams: "g",
  kg: "kg", kilogram: "kg", kilograms: "kg",
  ml: "ml", millilitre: "ml", millilitres: "ml",
  milliliter: "ml", milliliters: "ml",
  l: "l", litre: "l", litres: "l", liter: "l", liters: "l",
  cup: "cup", cups: "cup",
  tbsp: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp",
  tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp",
  oz: "oz", ounce: "oz", ounces: "oz",
  lb: "lb", lbs: "lb", pound: "lb", pounds: "lb",
};

/** Unit word right after an amount (spaces allowed), ending at a word boundary. */
const UNIT_AFTER_AMOUNT = new RegExp(
  `^(\\s*)(${Object.keys(UNIT_SPELLINGS).join("|")})(?![\\p{L}\\p{N}])`,
  "iu",
);

const ML_PER: Record<"cup" | "tbsp" | "tsp" | "l", number> = {
  cup: 240,
  tbsp: 15,
  tsp: 5,
  l: 1000,
};
const G_PER: Record<"oz" | "lb" | "kg", number> = { oz: 28.35, lb: 453.6, kg: 1000 };

/** Returns the converted [amount, unit], or null when the unit stays. */
function convert(
  amount: number,
  unit: Unit,
  system: UnitSystem,
): [number, Unit] | null {
  if (system === "metric") {
    if (unit === "oz" || unit === "lb") {
      const g = amount * G_PER[unit];
      return g >= 1000 ? [g / 1000, "kg"] : [g, "g"];
    }
    if (unit === "cup" || unit === "tbsp" || unit === "tsp") {
      const ml = amount * ML_PER[unit];
      return ml >= 1000 ? [ml / 1000, "l"] : [ml, "ml"];
    }
    return null;
  }
  if (unit === "g" || unit === "kg") {
    const oz = (unit === "kg" ? amount * 1000 : amount) / G_PER.oz;
    return oz >= 16 ? [oz / 16, "lb"] : [oz, "oz"];
  }
  if (unit === "ml" || unit === "l") {
    const ml = unit === "l" ? amount * 1000 : amount;
    if (ml < 15) return [ml / ML_PER.tsp, "tsp"];
    if (ml < 60) return [ml / ML_PER.tbsp, "tbsp"];
    return [ml / ML_PER.cup, "cup"];
  }
  return null;
}

function convertLine(text: string, system: UnitSystem): string {
  const match = AMOUNT_PATTERN.exec(text);
  if (!match?.groups) return text;
  const amount = parseAmount(match.groups);
  if (amount === null) return text;

  const end = match.index + match[0].length;
  const unitMatch = UNIT_AFTER_AMOUNT.exec(text.slice(end));
  if (!unitMatch) return text;

  const result = convert(amount, UNIT_SPELLINGS[unitMatch[2].toLowerCase()], system);
  if (!result) return text;
  const [value, unit] = result;

  let formatted = formatAmount(value);
  const unitText = unit === "cup" && Number(formatted) > 1 ? "cups" : unit;
  if (match.groups.decimal?.includes(",")) {
    formatted = formatted.replace(".", ",");
  }
  return (
    text.slice(0, match.index) +
    formatted +
    unitMatch[1] +
    unitText +
    text.slice(end + unitMatch[0].length)
  );
}

/**
 * Returns `markdown` with the first amount and unit of every ingredient line
 * converted to `system`. Only the lines `scaleRecipeMarkdown` changes are
 * touched; units already in the target system or unknown units are kept.
 */
export function convertRecipeMarkdown(
  markdown: string,
  system: UnitSystem,
): string {
  return mapIngredientLines(markdown, (text) => convertLine(text, system));
}
