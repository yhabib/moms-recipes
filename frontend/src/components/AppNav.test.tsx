import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AppNav } from "./AppNav";

vi.mock("./AuthButton", () => ({ AuthButton: () => <button>Sign in</button> }));

const render = (route: Parameters<typeof AppNav>[0]["route"]) =>
  renderToStaticMarkup(<AppNav route={route} />);

describe("AppNav", () => {
  const html = render({ name: "home" });

  it("renders a header with the wordmark linking home", () => {
    expect(html).toMatch(/<header class="app-header">/);
    expect(html).toMatch(/class="app-wordmark" href="#\/">Mom’s Recipes</);
  });

  it("lists the three page links and Add recipe", () => {
    expect(html).toContain(">Recipes<");
    expect(html).toContain(">What can I cook?<");
    expect(html).toContain(">Shopping list<");
    expect(html).toMatch(/ui-button--primary[^>]*>(<svg.*?<\/svg>)Add recipe</);
  });

  it("marks only the link of the current route", () => {
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="page"[^>]*>Recipes</);
    expect(render({ name: "cook" })).toMatch(/aria-current="page"[^>]*>What can I cook\?</);
  });

  it("keeps the menu closed and linked to its panel", () => {
    const button = html.match(/<button[^>]*menu-button[^>]*>/)![0];
    expect(button).toContain('aria-expanded="false"');
    expect(button).toContain("aria-controls=");
    expect(html).not.toContain("app-menu");
  });
});
