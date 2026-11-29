import type { ReactNode } from "react";
import type { ControlSize } from "./Button";
import "./TagChip.css";

export type TagChipProps = {
  children: ReactNode;
  size?: ControlSize;
  className?: string;
  pressed?: boolean;
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
};

/** With onClick a toggle button; without it a static label. */
export function TagChip({
  children,
  size = "default",
  className,
  pressed,
  disabled,
  title,
  onClick,
}: TagChipProps) {
  const base = `ui-chip ui-chip--${size}`;
  if (!onClick) {
    const classes = `${base} ui-chip--static`;
    return (
      <span className={className ? `${classes} ${className}` : classes} title={title}>
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={className ? `${base} ${className}` : base}
      aria-pressed={pressed ?? false}
      disabled={disabled}
      title={title}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
