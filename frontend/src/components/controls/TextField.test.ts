import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TextArea } from "./TextArea";
import { TextInput, inputClassName } from "./TextInput";

describe("inputClassName", () => {
  it("defaults to the default size", () => {
    expect(inputClassName()).toBe("ui-input ui-input--default");
  });

  it("uses the size and appends className", () => {
    expect(inputClassName({ size: "small", className: "grow" })).toBe(
      "ui-input ui-input--small grow",
    );
  });
});

describe("TextInput", () => {
  it("renders type=text by default", () => {
    const html = renderToStaticMarkup(createElement(TextInput));
    expect(html).toContain('type="text"');
    expect(html).toContain('class="ui-input ui-input--default"');
  });

  it("keeps a given type", () => {
    expect(renderToStaticMarkup(createElement(TextInput, { type: "search" }))).toContain(
      'type="search"',
    );
  });

  it("passes props through and outputs no size attribute", () => {
    const html = renderToStaticMarkup(
      createElement(TextInput, {
        size: "small",
        value: "abc",
        onChange: () => {},
        "aria-invalid": true,
        disabled: true,
      }),
    );
    expect(html).toContain('value="abc"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("disabled");
    expect(html).toContain("ui-input--small");
    expect(html).not.toMatch(/\ssize=/);
  });
});

describe("TextArea", () => {
  it("renders a textarea with the field classes", () => {
    const html = renderToStaticMarkup(createElement(TextArea, { size: "small" }));
    expect(html).toMatch(/^<textarea/);
    expect(html).toContain('class="ui-input ui-textarea ui-input--small"');
  });
});
