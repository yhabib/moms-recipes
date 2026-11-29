import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AppNav } from "./AppNav";

const html = renderToStaticMarkup(
  <AppNav route={{ name: "home" }}>
    <p>content</p>
  </AppNav>,
);

describe("AppNav", () => {
  it("renders a closed sidebar", () => {
    const aside = html.match(/<aside[^>]*>/)![0];
    expect(aside).toMatch(/class="sidebar"/);
    expect(aside).not.toContain("menu-open");
    expect(html).not.toContain("sidebar-scrim");
  });

  it("links the menu button to the panel", () => {
    const button = html.match(/<button[^>]*>/)![0];
    expect(button).toContain('aria-expanded="false"');
    const controls = button.match(/aria-controls="([^"]+)"/)![1];
    expect(html).toContain(`id="${controls}" class="sidebar-panel"`);
  });
});
