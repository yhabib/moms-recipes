import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TagFilter, type Filter } from "./TagFilter";

const noop = () => {};
const render = (tags: string[], selected: Filter, showFavourites = false) =>
  renderToStaticMarkup(createElement(TagFilter, { tags, selected, showFavourites, onChange: noop }));

describe("TagFilter", () => {
  it("renders All and one chip per tag", () => {
    const html = render(["a", "b", "c"], { kind: "all" });
    expect(html.match(/<button[^>]*class="ui-chip /g)).toHaveLength(4);
    expect(html).toMatch(/>All</);
  });

  it("offers Favourites only when asked to", () => {
    expect(render(["a"], { kind: "all" })).not.toContain("Favourites");
    expect(render(["a"], { kind: "all" }, true)).toMatch(/<svg.*?<\/svg>Favourites</);
  });

  it("marks only the selected chip as pressed", () => {
    const html = render(["a", "b", "c"], { kind: "tag", tag: "b" });
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*>b</);
    expect(render(["a"], { kind: "all" })).toMatch(/aria-pressed="true"[^>]*>All</);
    expect(render(["a"], { kind: "favourites" }, true)).toMatch(/aria-pressed="true"[^>]*>(<svg.*?<\/svg>)Favourites</);
  });
});
