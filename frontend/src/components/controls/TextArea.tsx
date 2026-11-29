import type { ComponentPropsWithRef } from "react";
import type { ControlSize } from "./Button";
import "./TextField.css";

export type TextAreaProps = ComponentPropsWithRef<"textarea"> & {
  size?: ControlSize;
};

export function TextArea({ size = "default", className, ...rest }: TextAreaProps) {
  const base = `ui-input ui-textarea ui-input--${size}`;
  return <textarea className={className ? `${base} ${className}` : base} {...rest} />;
}
