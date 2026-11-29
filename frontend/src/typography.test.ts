import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(resolve(dir, "index.css"), "utf8");

describe("typography in index.css", () => {
  it("declares a Fraunces @font-face with an existing woff2 file", () => {
    const rule = css.match(/@font-face\s*{[^}]*}/g)?.find((r) => /font-family:\s*["']?Fraunces["']?/.test(r));
    expect(rule).toBeDefined();
    const url = rule!.match(/url\(\s*["']?([^"')]+)["']?\s*\)/)?.[1];
    expect(url).toBeDefined();
    const file = resolve(dir, url!);
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file).subarray(0, 4).toString("latin1")).toBe("wOF2");
  });

  it("loads nothing from http:// or https://", () => {
    expect(css).not.toMatch(/url\(\s*["']?https?:/i);
    expect(css).not.toMatch(/@import[^;]*https?:/i);
  });

  it("defines every typography token", () => {
    const sizes = ["sm", "base", "lg", "xl", "2xl", "3xl"];
    const names = [
      "--font-display",
      "--font-body",
      "--weight-display",
      "--weight-strong",
      "--tracking-caps",
      "--measure",
      ...sizes.map((s) => `--leading-${s}`),
      ...sizes.map((s) => `--tracking-${s}`),
    ];
    for (const name of names) {
      expect(css, name).toMatch(new RegExp(`${name}\\s*:`));
    }
  });
});
