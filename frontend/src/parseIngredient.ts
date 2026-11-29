export type ParsedIngredient = {
  /** First (or only) amount, e.g. 2.5 for "2 1/2"; null when the line has no amount. */
  amount: number | null;
  /** Upper end of a range, e.g. 3 for "2-3"; null when the amount is not a range. */
  amountMax: number | null;
  /** Canonical unit; null when there is no recognised unit. */
  unit: string | null;
  /** The ingredient itself, trimmed, e.g. "flour". Empty string only if nothing is left. */
  name: string;
  /** Text after the first comma, or inside trailing parentheses, trimmed; null if none. */
  note: string | null;
};

const UNICODE_FRACTIONS: Record<string, number> = {
  "½": 1 / 2,
  "¼": 1 / 4,
  "¾": 3 / 4,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "⅛": 1 / 8,
  "⅜": 3 / 8,
  "⅝": 5 / 8,
  "⅞": 7 / 8,
  "⅕": 1 / 5,
  "⅖": 2 / 5,
  "⅗": 3 / 5,
  "⅘": 4 / 5,
  "⅙": 1 / 6,
  "⅚": 5 / 6,
};

const FRAC_CHARS = Object.keys(UNICODE_FRACTIONS).join("");
const SLASH = "[/⁄]";

// Tried in order at the current position (sticky).
const WHOLE_UNICODE = new RegExp(`(\\d+) ?([${FRAC_CHARS}])`, "y");
const MIXED = new RegExp(`(\\d+) (\\d+)${SLASH}(\\d+)`, "y");
const FRACTION = new RegExp(`(\\d+)${SLASH}(\\d+)`, "y");
const UNICODE_ONLY = new RegExp(`([${FRAC_CHARS}])`, "y");
const DECIMAL = /\d+(?:[.,]\d+)?/y;

const RANGE_DASH = /\s*[-–]\s*/y;
const RANGE_WORD = /\s+(?:to|or)\s+/iy;

const FL_OZ = /(?:fl\.?\s*oz\.?|fluid\s+ounces?)(?=$|[\s,(])/iy;
const UNIT_WORD = /([A-Za-z]+)\.?(?=$|[\s,(])/y;
const OF = /of(?:\s+|$)/iy;

const UNIT_ALIASES: Record<string, string[]> = {
  tsp: ["tsp", "teaspoon", "teaspoons", "t"],
  tbsp: ["tbsp", "tbs", "tablespoon", "tablespoons"],
  cup: ["cup", "cups", "c"],
  ml: ["ml", "millilitre", "millilitres", "milliliter", "milliliters"],
  l: ["l", "litre", "litres", "liter", "liters"],
  g: ["g", "gram", "grams"],
  kg: ["kg", "kilogram", "kilograms"],
  oz: ["oz", "ounce", "ounces"],
  lb: ["lb", "lbs", "pound", "pounds"],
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
  package: ["package", "packages", "pkg", "pkgs"],
};

const UNIT_LOOKUP = new Map<string, string>();
for (const [canonical, aliases] of Object.entries(UNIT_ALIASES)) {
  for (const alias of aliases) UNIT_LOOKUP.set(alias, canonical);
}

function matchAt(re: RegExp, s: string, pos: number): RegExpExecArray | null {
  re.lastIndex = pos;
  return re.exec(s);
}

type Amount = { value: number; end: number };

/**
 * Reads one amount at `pos`. Returns null when there is none, or "invalid"
 * when the text is a fraction with a zero denominator.
 */
function readAmount(s: string, pos: number): Amount | "invalid" | null {
  let m = matchAt(WHOLE_UNICODE, s, pos);
  if (m) {
    return {
      value: Number(m[1]) + UNICODE_FRACTIONS[m[2]],
      end: pos + m[0].length,
    };
  }
  m = matchAt(MIXED, s, pos);
  if (m) {
    if (Number(m[3]) === 0) return "invalid";
    return {
      value: Number(m[1]) + Number(m[2]) / Number(m[3]),
      end: pos + m[0].length,
    };
  }
  m = matchAt(FRACTION, s, pos);
  if (m) {
    if (Number(m[2]) === 0) return "invalid";
    return { value: Number(m[1]) / Number(m[2]), end: pos + m[0].length };
  }
  m = matchAt(UNICODE_ONLY, s, pos);
  if (m) return { value: UNICODE_FRACTIONS[m[1]], end: pos + m[0].length };
  m = matchAt(DECIMAL, s, pos);
  if (m) {
    return { value: Number(m[0].replace(",", ".")), end: pos + m[0].length };
  }
  return null;
}

function readUnit(
  s: string,
  pos: number,
  hasAmount: boolean,
): { unit: string; end: number } | null {
  let m = matchAt(FL_OZ, s, pos);
  if (m) return { unit: "fl oz", end: pos + m[0].length };
  m = matchAt(UNIT_WORD, s, pos);
  if (!m) return null;
  const word = m[1];
  // Without an amount, one-letter words are never units ("t shirt").
  if (!hasAmount && word.length === 1) return null;
  const unit = word === "T" ? "tbsp" : UNIT_LOOKUP.get(word.toLowerCase());
  if (!unit) return null;
  return { unit, end: pos + m[0].length };
}

function splitNote(text: string): { name: string; note: string | null } {
  const commaAt = text.indexOf(",");
  const head = commaAt === -1 ? text : text.slice(0, commaAt);
  const afterComma = commaAt === -1 ? "" : text.slice(commaAt + 1).trim();

  let name = head.trim();
  let paren = "";
  const pm = /^(.*?)\s*\(([^()]*)\)$/.exec(name);
  if (pm) {
    name = pm[1].trim();
    paren = pm[2].trim();
  }
  const note = [paren, afterComma].filter((p) => p !== "").join(", ");
  return { name, note: note === "" ? null : note };
}

export function parseIngredient(line: string): ParsedIngredient {
  let s = String(line ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[-*] /, "")
    .trim();

  let amount: number | null = null;
  let amountMax: number | null = null;
  let unit: string | null = null;
  let pos = 0;

  const first = readAmount(s, 0);
  if (first && first !== "invalid") {
    amount = first.value;
    pos = first.end;

    for (const sep of [RANGE_DASH, RANGE_WORD]) {
      const sm = matchAt(sep, s, pos);
      if (!sm) continue;
      const second = readAmount(s, pos + sm[0].length);
      if (second && second !== "invalid") {
        amountMax = second.value;
        pos = second.end;
        break;
      }
    }

    pos = skipSpaces(s, pos);
    const u = readUnit(s, pos, true);
    if (u) {
      unit = u.unit;
      pos = skipSpaces(s, u.end);
      const of = matchAt(OF, s, pos);
      if (of) pos = skipSpaces(s, pos + of[0].length);
    }
  } else if (!first) {
    const u = readUnit(s, 0, false);
    if (u) {
      let end = skipSpaces(s, u.end);
      const of = matchAt(OF, s, end);
      if (of) end = skipSpaces(s, end + of[0].length);
      // Keep a lone unit word as the name rather than losing the text.
      if (end < s.length) {
        unit = u.unit;
        pos = end;
      }
    }
  }

  s = s.slice(pos);
  const { name, note } = splitNote(s);
  return { amount, amountMax, unit, name, note };
}

function skipSpaces(s: string, pos: number): number {
  while (s[pos] === " ") pos++;
  return pos;
}
