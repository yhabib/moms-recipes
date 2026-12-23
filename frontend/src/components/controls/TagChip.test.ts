import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TagChip } from "./TagChip";

describe("TagChip", () => {
  it("renders a static span without onClick", () => {
    const html = renderToStaticMarkup(createElement(TagChip, null, "soup"));
    expect(html).toContain("<span");
    expect(html).toContain('class="ui-chip ui-chip--default ui-chip--static"');
    expect(html).not.toContain("<button");
  });

  it("renders a toggle button with onClick", () => {
    const html = renderToStaticMarkup(createElement(TagChip, { onClick: () => {}, children: "soup" }));
    expect(html).toContain("<button");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-pressed="false"');
  });

  it("reflects pressed", () => {
    const html = renderToStaticMarkup(
      createElement(TagChip, { onClick: () => {}, pressed: true, children: "soup" }),
    );
    expect(html).toContain('aria-pressed="true"');
  });

  it("applies size and className", () => {
    const html = renderToStaticMarkup(
      createElement(TagChip, { size: "small", className: "mt", children: "soup" }),
    );
    expect(html).toContain('class="ui-chip ui-chip--small ui-chip--static mt"');
  });

  it("passes disabled to the button", () => {
    const html = renderToStaticMarkup(
      createElement(TagChip, { onClick: () => {}, disabled: true, children: "soup" }),
    );
    expect(html).toContain("disabled");
  });
});
