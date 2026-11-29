import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TagFilter } from "./TagFilter";

const noop = () => {};
const render = (tags: string[], selected: string | null) =>
  renderToStaticMarkup(createElement(TagFilter, { tags, selected, onChange: noop }));

describe("TagFilter", () => {
  it("renders nothing without tags", () => {
    expect(render([], null)).toBe("");
  });

  it("renders one ui-chip button per tag", () => {
    const html = render(["a", "b", "c"], null);
    expect(html.match(/<button[^>]*class="ui-chip /g)).toHaveLength(3);
  });

  it("marks only the selected tag as pressed", () => {
    const html = render(["a", "b", "c"], "b");
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(2);
    expect(html).toMatch(/aria-pressed="true"[^>]*>(<svg.*?<\/svg>)?b</);
  });
});
