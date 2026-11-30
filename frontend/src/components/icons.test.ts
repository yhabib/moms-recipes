import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as icons from "./icons";

describe("icons", () => {
  it("exports the 18 icons", () => {
    expect(Object.keys(icons).filter((k) => k.endsWith("Icon"))).toHaveLength(18);
  });

  it("renders 20px stroke icons hidden from screen readers", () => {
    const html = renderToStaticMarkup(createElement(icons.PlusIcon));
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html).toContain('width="20"');
    expect(html).toContain('stroke="currentColor"');
    expect(html).toContain('stroke-width="1.5"');
    expect(html).toContain('stroke-linecap="round"');
    expect(html).toContain('stroke-linejoin="round"');
    expect(html).toContain('fill="none"');
    expect(html).toContain('aria-hidden="true"');
  });

  it("accepts a size", () => {
    expect(renderToStaticMarkup(createElement(icons.XIcon, { size: 16 }))).toContain('width="16"');
  });
});
