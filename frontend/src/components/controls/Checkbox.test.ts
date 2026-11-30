import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("renders a native checkbox with the check icon", () => {
    const html = renderToStaticMarkup(createElement(Checkbox, { "aria-label": "Eggs" }));
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('aria-label="Eggs"');
    expect(html).toContain("ui-checkbox__box");
    expect(html).toContain('aria-hidden="true"');
  });

  it("passes checked, disabled and className through", () => {
    const html = renderToStaticMarkup(
      createElement(Checkbox, { checked: true, onChange: () => {}, disabled: true, className: "mt" }),
    );
    expect(html).toContain("checked");
    expect(html).toContain("disabled");
    expect(html).toContain('class="ui-checkbox mt"');
  });
});
