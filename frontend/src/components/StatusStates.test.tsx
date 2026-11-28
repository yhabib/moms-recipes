import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Skeleton,
  type EmptyIllustration,
} from "./StatusStates";

const ILLUSTRATIONS: EmptyIllustration[] = [
  "recipes",
  "search",
  "favourites",
  "shopping",
  "cook",
  "notFound",
];

describe("Skeleton", () => {
  it("is aria-hidden with the shape class and inline size", () => {
    const html = renderToStaticMarkup(
      <Skeleton shape="block" width="10rem" height="4rem" className="x" />,
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("skeleton skeleton--block x");
    expect(html).toContain("width:10rem");
    expect(html).toContain("height:4rem");
  });

  it("defaults to the line shape", () => {
    expect(renderToStaticMarkup(<Skeleton />)).toContain("skeleton--line");
  });
});

describe("LoadingState", () => {
  it("is a polite busy status with the label", () => {
    const html = renderToStaticMarkup(
      <LoadingState label="Loading recipes">
        <Skeleton />
      </LoadingState>,
    );
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Loading recipes");
    expect(html).toContain("skeleton");
  });
});

describe("EmptyState", () => {
  it.each(ILLUSTRATIONS)("renders an svg for %s", (illustration) => {
    const html = renderToStaticMarkup(
      <EmptyState illustration={illustration} message="Nothing here" />,
    );
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
    expect(html).toContain("Nothing here");
    expect(html).not.toContain("empty-state__action");
  });

  it("renders the action and compact class", () => {
    const html = renderToStaticMarkup(
      <EmptyState
        illustration="recipes"
        message="No recipes"
        action={<a href="#/new">Add one</a>}
        compact
      />,
    );
    expect(html).toContain("empty-state empty-state--compact");
    expect(html).toContain('<div class="empty-state__action"><a href="#/new">Add one</a></div>');
  });
});

describe("ErrorState", () => {
  it("renders an alert with message, detail and retry button", () => {
    const html = renderToStaticMarkup(
      <ErrorState message="Could not load" detail="boom" onRetry={() => {}} />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("Could not load");
    expect(html).toContain('<p class="error-state__detail">boom</p>');
    expect(html).toContain("Try again");
    expect(html).not.toContain("disabled");
  });

  it("shows Retrying… and disables the button while retrying", () => {
    const html = renderToStaticMarkup(
      <ErrorState message="Oops" onRetry={() => {}} retrying compact />,
    );
    expect(html).toContain("Retrying…");
    expect(html).toContain("disabled");
    expect(html).toContain("error-state--compact");
    expect(html).not.toContain("error-state__detail");
  });

  it("passes onRetry as the button click handler", () => {
    const onRetry = vi.fn();
    const tree = ErrorState({ message: "Oops", onRetry });
    const children = (tree.props as { children: unknown[] }).children;
    const button = children.find(
      (c) => (c as { type?: unknown } | null)?.type === "button",
    ) as { props: { onClick: () => void } };
    expect(button.props.onClick).toBe(onRetry);
    button.props.onClick();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
