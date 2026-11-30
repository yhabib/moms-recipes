export type Plate = "oat" | "butter" | "sage" | "clay" | "steam" | "beet";

const PLATE_BY_TAG: Record<string, Plate> = {
  soup: "clay",
  salad: "sage",
  vegan: "sage",
  vegetarian: "sage",
  baking: "butter",
  bread: "butter",
  breakfast: "butter",
  dessert: "beet",
  fish: "steam",
  quick: "steam",
  beef: "oat",
  chicken: "oat",
  main: "oat",
  pasta: "oat",
  "side dish": "oat",
};

const PLATES: readonly Plate[] = ["oat", "butter", "sage", "clay", "steam", "beet"];

/** 32-bit FNV-1a hash of the string's UTF-16 code units. */
function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** The plate of a recipe: its first matching tag wins, else a stable pick from the id. */
export function plateFor(id: string, tags: readonly string[]): Plate {
  for (const tag of tags) {
    const plate = PLATE_BY_TAG[tag.trim().toLowerCase()];
    if (plate) return plate;
  }
  return PLATES[fnv1a(id) % PLATES.length];
}
