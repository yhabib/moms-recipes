import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SidebarActions } from "./SidebarActions";

vi.mock("../backend", () => ({ backend: {} }));

describe("SidebarActions", () => {
  it("marks the link of the current route", () => {
    const html = renderToStaticMarkup(
      <SidebarActions route={{ name: "cook" }} canSurprise onSurprise={() => {}} />,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/class="cook-link active"[^>]*aria-current="page"/);
    expect(html).toContain('class="shopping-list-link"');
  });

  it("marks no link on the home page", () => {
    const html = renderToStaticMarkup(
      <SidebarActions route={{ name: "home" }} canSurprise onSurprise={() => {}} />,
    );
    expect(html).not.toContain("aria-current");
  });

  it("disables the surprise button when there is nothing to open", () => {
    const off = renderToStaticMarkup(
      <SidebarActions route={{ name: "home" }} canSurprise={false} onSurprise={() => {}} />,
    );
    const on = renderToStaticMarkup(
      <SidebarActions route={{ name: "home" }} canSurprise onSurprise={() => {}} />,
    );
    expect(off).toMatch(/<button[^>]*disabled=""/);
    expect(on).not.toMatch(/<button[^>]*disabled/);
  });

  it("renders a decorative svg icon and a text label for each action", () => {
    const html = renderToStaticMarkup(
      <SidebarActions route={{ name: "home" }} canSurprise onSurprise={() => {}} />,
    );
    expect(html.match(/<svg[^>]*aria-hidden="true"/g)).toHaveLength(4);
    expect(html.match(/focusable="false"/g)).toHaveLength(4);
    for (const label of ["Add a recipe", "Surprise me", "Shopping list", "What can I cook?"]) {
      expect(html).toMatch(new RegExp(`</svg>${label.replace("?", "\\?")}<`));
    }
    expect(html).not.toContain("+ Add");
  });

  it.each([
    [{ name: "newRecipe" } as const, "add-recipe-link"],
    [{ name: "shoppingList" } as const, "shopping-list-link"],
  ])("marks only the %o link as current", (route, cls) => {
    const html = renderToStaticMarkup(
      <SidebarActions route={route} canSurprise onSurprise={() => {}} />,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`class="${cls} active"[^>]*aria-current="page"`));
  });
});
