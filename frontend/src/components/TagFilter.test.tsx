import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TagFilter } from "./TagFilter";

const noop = () => {};

describe("TagFilter", () => {
  it("renders nothing for an empty tag list", () => {
    expect(renderToStaticMarkup(<TagFilter tags={[]} selected={null} onChange={noop} />)).toBe("");
  });

  it("marks only the selected chip and gives it a check icon", () => {
    const html = renderToStaticMarkup(<TagFilter tags={["a", "b", "c"]} selected="b" onChange={noop} />);
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(2);
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*><svg[^>]*aria-hidden="true"[^>]*focusable="false"[^>]*>.*<\/svg>b</);
    expect(html).toContain('role="group" aria-label="Filter by tag"');
  });

  it("has no pressed chip or icon without a selection", () => {
    const html = renderToStaticMarkup(<TagFilter tags={["a"]} selected={null} onChange={noop} />);
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).not.toContain("<svg");
  });
});
