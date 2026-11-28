import { Difficulty, type NewRecipe } from "./backend/api/backend";

export type RecipeField =
  | "name"
  | "servings"
  | "prepMinutes"
  | "cookMinutes"
  | "difficulty"
  | "tags"
  | "photo"
  | "ingredients"
  | "steps";
export type FieldErrors = Partial<Record<RecipeField, string>>;

/** The raw text of the form's fields, as typed. `difficulty` is "" | "easy" | "medium" | "hard". */
export interface RecipeFormFields {
  name: string;
  description: string;
  servings: string;
  prepMinutes: string;
  cookMinutes: string;
  difficulty: string;
  tags: string;
  ingredients: string;
  steps: string;
}

/** Same limits as the backend (backend/src/lib/Recipes.mo). */
export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;
export const MAX_MINUTES = 1440;

/** Splits a textarea into trimmed, non-empty lines. */
export function toLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/**
 * Splits comma-separated tags, trims and lowercases each one, and drops
 * blank ones and duplicates (keeping the first occurrence and its order).
 */
export function toTags(text: string): string[] {
  const tags: string[] = [];
  for (const part of text.split(",")) {
    const tag = part.trim().toLowerCase();
    if (tag !== "" && !tags.includes(tag)) tags.push(tag);
  }
  return tags;
}

/**
 * Parses an optional minutes field: blank means "not given" (`undefined`),
 * a whole number from 0 to MAX_MINUTES is returned as a bigint, and anything
 * else is invalid (`null`).
 */
export function parseMinutes(text: string): bigint | undefined | null {
  const trimmed = text.trim();
  if (trimmed === "") return undefined;
  if (!/^\d+$/.test(trimmed) || Number(trimmed) > MAX_MINUTES) return null;
  return BigInt(trimmed);
}

export const DIFFICULTIES: Record<string, Difficulty> = {
  easy: Difficulty.easy,
  medium: Difficulty.medium,
  hard: Difficulty.hard,
};

/** The message for one field, or undefined when it is valid. "photo" is never checked here. */
export function validateField(field: RecipeField, fields: RecipeFormFields): string | undefined {
  switch (field) {
    case "name":
      return fields.name.trim() === "" ? "Enter a name." : undefined;
    case "servings": {
      const text = fields.servings.trim();
      return !/^\d+$/.test(text) || Number(text) < 1
        ? "Servings must be a whole number of at least 1."
        : undefined;
    }
    case "prepMinutes":
      return parseMinutes(fields.prepMinutes) === null
        ? `Prep time must be a whole number of minutes from 0 to ${MAX_MINUTES}.`
        : undefined;
    case "cookMinutes":
      return parseMinutes(fields.cookMinutes) === null
        ? `Cook time must be a whole number of minutes from 0 to ${MAX_MINUTES}.`
        : undefined;
    case "tags": {
      const tags = toTags(fields.tags);
      if (tags.length > MAX_TAGS) return `Use at most ${MAX_TAGS} tags.`;
      if (tags.some((tag) => [...tag].length > MAX_TAG_LENGTH)) {
        return `Each tag can be at most ${MAX_TAG_LENGTH} characters.`;
      }
      return undefined;
    }
    case "ingredients":
      return toLines(fields.ingredients).length === 0 ? "Add at least one ingredient." : undefined;
    case "steps":
      return toLines(fields.steps).length === 0 ? "Add at least one step." : undefined;
    case "difficulty":
    case "photo":
      return undefined;
  }
}

const FIELDS: RecipeField[] = [
  "name",
  "servings",
  "prepMinutes",
  "cookMinutes",
  "difficulty",
  "tags",
  "photo",
  "ingredients",
  "steps",
];

/** Checks every field. `recipe` is the NewRecipe to save without its photo, or null when `errors` is not empty. */
export function validateRecipeForm(fields: RecipeFormFields): {
  errors: FieldErrors;
  recipe: Omit<NewRecipe, "photo"> | null;
} {
  const errors: FieldErrors = {};
  for (const field of FIELDS) {
    const message = validateField(field, fields);
    if (message !== undefined) errors[field] = message;
  }
  const prep = parseMinutes(fields.prepMinutes);
  const cook = parseMinutes(fields.cookMinutes);
  if (Object.keys(errors).length > 0 || prep === null || cook === null) {
    return { errors, recipe: null };
  }
  return {
    errors,
    recipe: {
      name: fields.name.trim(),
      description: fields.description.trim(),
      servings: BigInt(fields.servings.trim()),
      ingredients: toLines(fields.ingredients),
      steps: toLines(fields.steps),
      tags: toTags(fields.tags),
      prepMinutes: prep,
      cookMinutes: cook,
      difficulty: DIFFICULTIES[fields.difficulty],
    },
  };
}
