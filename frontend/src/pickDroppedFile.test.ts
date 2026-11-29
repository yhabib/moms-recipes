import { describe, expect, it } from "vitest";
import { pickDroppedFile } from "./pickDroppedFile";

describe("pickDroppedFile", () => {
  it("picks the first image among several files", () => {
    const files = [{ type: "text/plain" }, { type: "image/png" }, { type: "image/jpeg" }];
    expect(pickDroppedFile(files)).toBe(files[1]);
  });

  it("falls back to the first file when none is an image", () => {
    const files = [{ type: "text/plain" }, { type: "application/pdf" }];
    expect(pickDroppedFile(files)).toBe(files[0]);
  });

  it("returns null for null, undefined and an empty list", () => {
    expect(pickDroppedFile(null)).toBeNull();
    expect(pickDroppedFile(undefined)).toBeNull();
    expect(pickDroppedFile([])).toBeNull();
  });
});
