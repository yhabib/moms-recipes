import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

function parseVars(block: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const text = block.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of text.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    vars[m[1]] = m[2].trim();
  }
  return vars;
}

const darkStart = css.indexOf("@media (prefers-color-scheme: dark)");
const darkBlock = css.slice(darkStart);
const lightBlock = css.slice(0, darkStart).match(/:root\s*\{([\s\S]*?)\n\}/)![1];
const darkRoot = darkBlock.match(/:root\s*\{([\s\S]*?)\n {2}\}/)![1];
const dark = parseVars(darkRoot);
const light = parseVars(lightBlock);

function rgb(hex: string): number[] {
  expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const x = luminance(dark[a] ?? a);
  const y = luminance(dark[b] ?? b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("dark theme tokens", () => {
  it("has AA text contrast on surfaces", () => {
    for (const fg of ["--fg", "--muted", "--accent", "--link", "--danger"]) {
      for (const bg of ["--bg", "--panel", "--accent-soft"]) {
        expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const fg of ["--fg", "--muted"]) {
      expect(contrast(fg, "--hover-bg"), `${fg} on --hover-bg`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast("--accent-fg", "--accent")).toBeGreaterThanOrEqual(4.5);
  });

  it("has visible focus outlines and borders", () => {
    for (const bg of ["--bg", "--panel"]) {
      expect(contrast("--accent", bg)).toBeGreaterThanOrEqual(3);
      expect(contrast("--border-strong", bg)).toBeGreaterThanOrEqual(3);
      expect(contrast("--border", bg)).toBeGreaterThanOrEqual(1.2);
    }
  });

  it("keeps surfaces warm (red >= green >= blue)", () => {
    for (const name of ["--bg", "--panel", "--accent-soft"]) {
      const [r, g, b] = rgb(dark[name]);
      expect(r, name).toBeGreaterThanOrEqual(g);
      expect(g, name).toBeGreaterThanOrEqual(b);
    }
  });

  it("uses no pure black", () => {
    expect(darkRoot).not.toMatch(/#000(000)?\b|\bblack\b|rgba?\(\s*0(\s+|\s*,\s*)0(\s+|\s*,\s*)0/i);
  });

  it("dims photos slightly", () => {
    const m = dark["--photo-filter"].match(/^brightness\(([\d.]+)\)$/);
    expect(m).not.toBeNull();
    const x = Number(m![1]);
    expect(x).toBeGreaterThanOrEqual(0.85);
    expect(x).toBeLessThanOrEqual(0.9);
  });
});

describe("light theme tokens", () => {
  it("keeps the light photo filter and hover fill", () => {
    expect(light["--hover-bg"]).toBe("#ECE6DB");
    expect(light["--photo-filter"]).toBe("none");
  });
});

const themes = { light: { ...light }, dark: { ...light, ...dark } } as const;

function themeContrast(theme: Record<string, string>, a: string, b: string): number {
  const x = luminance(theme[a]);
  const y = luminance(theme[b]);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe.each(Object.entries(themes))("%s theme accessibility", (_name, theme) => {
  const textPairs = [
    ["--fg", "--bg"],
    ["--fg", "--panel"],
    ["--muted", "--bg"],
    ["--muted", "--panel"],
    ["--accent", "--bg"],
    ["--accent", "--panel"],
    ["--accent-fg", "--accent"],
    ["--danger", "--bg"],
    ["--danger", "--panel"],
  ];
  it.each(textPairs)("text %s on %s is at least 4.5:1", (a, b) => {
    expect(themeContrast(theme, a, b)).toBeGreaterThanOrEqual(4.5);
  });

  const surfaces = ["--bg", "--panel", "--accent-soft"];
  it.each(surfaces)("--border-strong against %s is at least 3:1", (s) => {
    expect(themeContrast(theme, "--border-strong", s)).toBeGreaterThanOrEqual(3);
  });
  it.each(surfaces)("focus ring color (--accent) against %s is at least 3:1", (s) => {
    expect(themeContrast(theme, "--accent", s)).toBeGreaterThanOrEqual(3);
  });
});

describe("accessibility tokens", () => {
  it("defines the tap target and focus ring color", () => {
    expect(light["--tap-target"]).toBe("44px");
    expect(light["--focus-ring-color"]).toBe("var(--accent)");
  });
});

describe.each(Object.entries(themes))("%s theme plates", (_name, theme) => {
  const plates = ["oat", "butter", "sage", "clay", "steam", "beet"];
  it.each(plates)("--fg and the ink of %s are at least 4.5:1 on the plate", (p) => {
    expect(themeContrast(theme, "--fg", `--plate-${p}`)).toBeGreaterThanOrEqual(4.5);
    expect(themeContrast(theme, `--plate-${p}-ink`, `--plate-${p}`)).toBeGreaterThanOrEqual(4.5);
  });
});
