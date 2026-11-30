import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RecipeColumns } from "./RecipeColumns";

function render() {
  return renderToStaticMarkup(
    <RecipeColumns
      ingredients={<ul><li>flour</li></ul>}
      steps={<ol><li>mix</li></ol>}
    />,
  );
}

function section(html: string, cls: string) {
  const m = html.match(
    new RegExp(`<section class="${cls}" aria-labelledby="([^"]+)">(.*?)</section>`),
  );
  if (!m) throw new Error(`no section ${cls}`);
  return { labelledBy: m[1], inner: m[2] };
}

describe("RecipeColumns", () => {
  it("renders Ingredients before Steps", () => {
    const html = render();
    expect(html.startsWith('<div class="recipe-columns">')).toBe(true);
    expect(html.indexOf(">Ingredients</h2>")).toBeGreaterThan(-1);
    expect(html.indexOf(">Ingredients</h2>")).toBeLessThan(html.indexOf(">Steps</h2>"));
  });

  it("labels each section by its heading", () => {
    const html = render();
    for (const [cls, title] of [
      ["recipe-columns-ingredients", "Ingredients"],
      ["recipe-columns-steps", "Steps"],
    ]) {
      const { labelledBy, inner } = section(html, cls);
      expect(inner).toContain(`<h2 id="${labelledBy}">${title}</h2>`);
    }
    expect(section(html, "recipe-columns-ingredients").labelledBy).not.toBe(
      section(html, "recipe-columns-steps").labelledBy,
    );
  });

  it("puts children in the right section", () => {
    const html = render();
    expect(section(html, "recipe-columns-ingredients").inner).toContain("<ul><li>flour</li></ul>");
    expect(section(html, "recipe-columns-steps").inner).toContain("<ol><li>mix</li></ol>");
    expect(section(html, "recipe-columns-steps").inner).not.toContain("flour");
  });

  it("renders tools below the heading and the footer below the list", () => {
    const html = renderToStaticMarkup(
      <RecipeColumns
        ingredients={<ul><li>flour</li></ul>}
        steps={<ol><li>mix</li></ol>}
        ingredientsTools={<b>tools</b>}
        ingredientsFooter={<i>footer</i>}
      />,
    );
    const inner = section(html, "recipe-columns-ingredients").inner;
    expect(inner).toContain('<div class="recipe-columns-tools"><b>tools</b></div>');
    expect(inner).toContain('<div class="recipe-columns-footer"><i>footer</i></div>');
    expect(inner.indexOf("</h2>")).toBeLessThan(inner.indexOf("tools"));
    expect(inner.indexOf("tools")).toBeLessThan(inner.indexOf("<ul>"));
    expect(inner.indexOf("</ul>")).toBeLessThan(inner.indexOf("footer"));
  });

  it("leaves out the tools and footer wrappers when not given", () => {
    const html = render();
    expect(html).not.toContain("recipe-columns-tools");
    expect(html).not.toContain("recipe-columns-footer");
  });
});
