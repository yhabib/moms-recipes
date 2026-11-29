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
});
