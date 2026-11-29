import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button, buttonClassName } from "./Button";

describe("buttonClassName", () => {
  it("defaults to secondary and default size", () => {
    expect(buttonClassName()).toBe("ui-button ui-button--secondary ui-button--default");
  });

  it("uses the given variant and size and appends className", () => {
    expect(buttonClassName({ variant: "danger", size: "small", className: "mt" })).toBe(
      "ui-button ui-button--danger ui-button--small mt",
    );
  });
});

describe("Button", () => {
  it("renders type=button by default", () => {
    const html = renderToStaticMarkup(createElement(Button, null, "Go"));
    expect(html).toContain('type="button"');
    expect(html).toContain('class="ui-button ui-button--secondary ui-button--default"');
  });

  it("keeps type=submit when passed", () => {
    const html = renderToStaticMarkup(createElement(Button, { type: "submit" }, "Go"));
    expect(html).toContain('type="submit"');
    expect(html).not.toContain('type="button"');
  });

  it("passes disabled, aria-label and aria-pressed through", () => {
    const html = renderToStaticMarkup(
      createElement(Button, { disabled: true, "aria-label": "Star", "aria-pressed": true, variant: "icon" }),
    );
    expect(html).toContain("disabled");
    expect(html).toContain('aria-label="Star"');
    expect(html).toContain('aria-pressed="true"');
  });
});
