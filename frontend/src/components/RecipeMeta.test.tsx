import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../backend", () => ({ backend: {}, agent: {}, rootKey: undefined }));

import { Difficulty } from "../backend/api/backend";
import { RecipeMeta, timeSummary } from "./RecipeMeta";

describe("timeSummary", () => {
  it("shows the total and both parts", () => {
    expect(timeSummary(10, 40)).toEqual({ value: "50 min", detail: "Prep 10 min · Cook 40 min" });
  });
  it("handles prep only", () => {
    expect(timeSummary(15, undefined)).toEqual({ value: "15 min", detail: "Prep" });
  });
  it("handles cook only", () => {
    expect(timeSummary(undefined, 90)).toEqual({ value: "1 h 30 min", detail: "Cook" });
  });
  it("returns null for neither", () => {
    expect(timeSummary()).toBeNull();
  });
  it("treats zero as given", () => {
    expect(timeSummary(0, 0)).toEqual({ value: "0 min", detail: "Prep 0 min · Cook 0 min" });
    expect(timeSummary(0, undefined)).toEqual({ value: "0 min", detail: "Prep" });
  });
});

describe("RecipeMeta", () => {
  it("renders the items in order", () => {
    const html = renderToStaticMarkup(
      <RecipeMeta
        prepMinutes={10n}
        cookMinutes={40n}
        difficulty={Difficulty.easy}
        tags={["soup"]}
      />,
    );
    const at = ["Time", "Difficulty", "Tags"].map((l) => html.indexOf(`>${l}</dt>`));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(html).toContain("<dl");
    expect(html).toContain("recipe-meta-row-detail");
    expect(html).toContain("Prep 10 min · Cook 40 min");
    expect(html).toContain(">Easy<");
    expect(html).toContain("soup");
  });

  it("leaves out missing items", () => {
    const html = renderToStaticMarkup(<RecipeMeta difficulty={Difficulty.hard} tags={[]} />);
    expect(html).toContain(">Difficulty</dt>");
    expect(html).not.toContain(">Time</dt>");
    expect(html).not.toContain(">Tags</dt>");
  });

  it("has no servings item and uses the overline for labels", () => {
    const html = renderToStaticMarkup(<RecipeMeta difficulty={Difficulty.easy} tags={[]} />);
    expect(html).not.toContain("Servings");
    expect(html).toContain('class="overline recipe-meta-row-label"');
  });

  it("renders nothing when nothing is given", () => {
    expect(renderToStaticMarkup(<RecipeMeta tags={[]} />)).toBe("");
  });
});
