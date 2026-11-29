import type { ReactNode } from "react";
import "./StatusStates.css";

export type EmptyIllustration =
  | "recipes"
  | "search"
  | "favourites"
  | "shopping"
  | "cook"
  | "notFound";

export function Skeleton({
  shape = "line",
  width,
  height,
  className,
}: {
  shape?: "line" | "block" | "circle" | "pill";
  width?: string;
  height?: string;
  className?: string;
}) {
  const style = width || height ? { width, height } : undefined;
  return (
    <span
      aria-hidden="true"
      className={`skeleton skeleton--${shape}${className ? ` ${className}` : ""}`}
      style={style}
    />
  );
}

export function LoadingState({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`loading-state${className ? ` ${className}` : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="loading-state__label">{label}</span>
      {children}
    </div>
  );
}

function Illustration({ name }: { name: EmptyIllustration }) {
  let art: ReactNode;
  switch (name) {
    case "recipes":
      art = (
        <>
          <rect x="14" y="10" width="68" height="76" rx="6" />
          <path d="M26 28h44M26 42h44M26 56h28" />
          <path className="state-accent" d="M26 70h16" />
        </>
      );
      break;
    case "search":
      art = (
        <>
          <circle cx="42" cy="42" r="26" />
          <path d="M61 61l24 24" className="state-accent" />
          <path d="M32 42a10 10 0 0 1 10-10" />
        </>
      );
      break;
    case "favourites":
      art = (
        <path
          className="state-accent"
          d="M48 82C20 62 12 48 12 36a18 18 0 0 1 36-6 18 18 0 0 1 36 6c0 12-8 26-36 46z"
        />
      );
      break;
    case "shopping":
      art = (
        <>
          <path d="M16 38h64l-8 40a6 6 0 0 1-6 5H30a6 6 0 0 1-6-5z" />
          <path className="state-accent" d="M32 38l12-20M64 38L52 18" />
          <path d="M38 52v18M58 52v18" />
        </>
      );
      break;
    case "cook":
      art = (
        <>
          <path d="M18 44h60v22a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14z" />
          <path d="M10 50h8M78 50h8" />
          <path className="state-accent" d="M36 34c-4-6 4-8 0-14M52 34c-4-6 4-8 0-14M68 34c-4-6 4-8 0-14" />
        </>
      );
      break;
    case "notFound":
      art = (
        <>
          <circle cx="48" cy="48" r="34" />
          <circle cx="48" cy="48" r="22" />
          <path
            className="state-accent"
            d="M42 42a6 6 0 1 1 8 5.6c-2 1-2 2.4-2 4.4M48 60v1"
          />
        </>
      );
      break;
  }
  return (
    <svg
      className="empty-state__illustration"
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {art}
    </svg>
  );
}

export function EmptyState({
  illustration,
  message,
  action,
  compact,
}: {
  illustration: EmptyIllustration;
  message: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state${compact ? " empty-state--compact" : ""}`}>
      <Illustration name={illustration} />
      <p className="empty-state__message">{message}</p>
      {action ? <div className="empty-state__action">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  detail,
  onRetry,
  retrying,
  compact,
}: {
  message: string;
  detail?: string;
  onRetry: () => void;
  retrying?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={`error-state${compact ? " error-state--compact" : ""}`}
      role="alert"
    >
      <svg
        className="error-state__icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M12 3L2 21h20z" />
        <path d="M12 10v5M12 18v.5" />
      </svg>
      <p className="error-state__message">{message}</p>
      {detail ? <p className="error-state__detail">{detail}</p> : null}
      <button
        type="button"
        className="error-state__retry"
        onClick={onRetry}
        disabled={retrying}
      >
        {retrying ? "Retrying…" : "Try again"}
      </button>
    </div>
  );
}
