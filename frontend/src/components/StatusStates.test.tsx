import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Skeleton,
} from "./StatusStates";
import { Button } from "./controls/Button";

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
  it("renders the line, the sentence and no illustration", () => {
    const html = renderToStaticMarkup(
      <EmptyState message="Nothing here" detail="Add something." />,
    );
    expect(html).not.toContain("<svg");
    expect(html).toContain('<p class="empty-state__message">Nothing here</p>');
    expect(html).toContain('<p class="empty-state__detail">Add something.</p>');
    expect(html).not.toContain("empty-state__action");
  });

  it("renders the action", () => {
    const html = renderToStaticMarkup(
      <EmptyState message="No recipes" action={<a href="#/new">Add one</a>} />,
    );
    expect(html).toContain('<div class="empty-state__action"><a href="#/new">Add one</a></div>');
  });

  it("compact shows the muted sentence only", () => {
    const html = renderToStaticMarkup(
      <EmptyState compact message="No favourites yet." detail="x" action={<a href="#/">y</a>} />,
    );
    expect(html).toContain("empty-state empty-state--compact");
    expect(html).toContain('<p class="empty-state__detail">No favourites yet.</p>');
    expect(html).not.toContain("empty-state__message");
    expect(html).not.toContain("empty-state__action");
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
    expect(html).toContain("ui-button--secondary");
    expect(html).toContain("Try again");
    expect(html).not.toContain("disabled");
    expect(html).not.toContain("<svg");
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
      (c) => (c as { type?: unknown } | null)?.type === Button,
    ) as { props: { onClick: () => void } };
    expect(button.props.onClick).toBe(onRetry);
    button.props.onClick();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
