import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecipeTags } from "./RecipeTags";

describe("RecipeTags", () => {
  it("renders nothing without tags", () => {
    expect(renderToStaticMarkup(createElement(RecipeTags, { tags: [] }))).toBe("");
  });

  it("renders one static small chip per tag with the recipe-tag class", () => {
    const html = renderToStaticMarkup(createElement(RecipeTags, { tags: ["soup", "vegan"] }));
    expect(html).toContain('<ul class="recipe-tags"');
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain('<span class="ui-chip ui-chip--small ui-chip--static recipe-tag">soup</span>');
    expect(html).toContain('<span class="ui-chip ui-chip--small ui-chip--static recipe-tag">vegan</span>');
    expect(html).not.toContain("<button");
  });
});
