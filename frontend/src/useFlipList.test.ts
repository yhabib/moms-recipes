// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseDurationMs, planFlip, type FlipRect } from "./useFlipList";

const rect = (x: number, y: number, width = 100, height = 50): FlipRect => ({ x, y, width, height });
const map = (entries: [string, FlipRect][]) => new Map(entries);

describe("parseDurationMs", () => {
  it("parses ms, s and whitespace", () => {
    expect(parseDurationMs("200ms")).toBe(200);
    expect(parseDurationMs(" 0.2s ")).toBe(200);
    expect(parseDurationMs("0ms")).toBe(0);
    expect(parseDurationMs("0s")).toBe(0);
  });
  it("returns null for empty or garbage", () => {
    expect(parseDurationMs("")).toBeNull();
    expect(parseDurationMs("fast")).toBeNull();
    expect(parseDurationMs("-5ms")).toBeNull();
    expect(parseDurationMs("NaN")).toBeNull();
    expect(parseDurationMs("200")).toBeNull();
  });
});

describe("planFlip", () => {
  it("gives no moves for unchanged positions", () => {
    const m = map([["a", rect(0, 0)]]);
    expect(planFlip(m, map([["a", rect(0.2, 0.3)]]))).toEqual([]);
  });
  it("gives dx and dy from old to new", () => {
    expect(planFlip(map([["a", rect(10, 20)]]), map([["a", rect(110, 70)]]))).toEqual([
      { key: "a", dx: -100, dy: -50 },
    ]);
  });
  it("skips entering and leaving keys", () => {
    expect(planFlip(map([["gone", rect(0, 0)]]), map([["new", rect(5, 5)]]))).toEqual([]);
  });
  it("skips zero-size rects", () => {
    expect(planFlip(map([["a", rect(0, 0, 0, 10)]]), map([["a", rect(50, 0)]]))).toEqual([]);
    expect(planFlip(map([["a", rect(0, 0)]]), map([["a", rect(50, 0, 10, 0)]]))).toEqual([]);
  });
  it("follows the order of after", () => {
    const before = map([
      ["a", rect(0, 0)],
      ["b", rect(100, 0)],
    ]);
    const after = map([
      ["b", rect(0, 0)],
      ["a", rect(100, 0)],
    ]);
    expect(planFlip(before, after).map((m) => m.key)).toEqual(["b", "a"]);
  });
});
