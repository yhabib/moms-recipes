import type { ReactNode } from "react";
import { Button } from "./controls/Button";
import "./StatusStates.css";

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

/**
 * Nothing to show. `message` is the one line in italic serif, `detail` the
 * sentence below it and `action` one secondary button. The compact variant
 * shows the message only, as plain muted text.
 */
export function EmptyState({
  message,
  detail,
  action,
  compact,
}: {
  message: string;
  detail?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="empty-state empty-state--compact">
        <p className="empty-state__detail">{message}</p>
      </div>
    );
  }
  return (
    <div className="empty-state">
      <p className="empty-state__message">{message}</p>
      {detail ? <p className="empty-state__detail">{detail}</p> : null}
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
      <p className="error-state__message">{message}</p>
      {detail ? <p className="error-state__detail">{detail}</p> : null}
      <Button variant="secondary" onClick={onRetry} disabled={retrying}>
        {retrying ? "Retrying…" : "Try again"}
      </Button>
    </div>
  );
}
