import { LoaderCircle } from "lucide-react";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "on-emphasis";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Loading keeps the button's geometry identical: the label and status text are
   * stacked in one grid cell, so the control reserves the wider of the two and
   * the icon slot is always present once a status word exists. Width never grows.
   */
  loading?: boolean;
  statusText?: string;
  icon?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
  /** Opt-in initial focus target for a Dialog's cancel control. */
  "data-autofocus"?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "secondary",
    size = "md",
    loading = false,
    statusText,
    icon,
    iconRight,
    fullWidth = false,
    className,
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  const classes = [
    "if-btn",
    `if-btn--${variant}`,
    `if-btn--${size}`,
    fullWidth ? "if-btn--full" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  const spinnerSize = size === "sm" ? 14 : size === "lg" ? 18 : 16;
  const reserveStatus = Boolean(statusText);
  const iconSlot = loading ? (
    <LoaderCircle
      className="if-btn__spinner"
      size={spinnerSize}
      strokeWidth={1.75}
      aria-hidden="true"
    />
  ) : (
    icon
  );
  const accessibleLabel =
    loading && statusText && typeof children === "string"
      ? `${children} — ${statusText}`
      : undefined;

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      aria-label={accessibleLabel}
      {...rest}
    >
      {reserveStatus || iconSlot ? <span className="if-btn__icon">{iconSlot}</span> : null}
      <span className="if-btn__content">
        <span className="if-btn__label">{children}</span>
        {reserveStatus ? (
          <span className="if-btn__status" aria-hidden="true">
            {statusText}
          </span>
        ) : null}
      </span>
      {iconRight}
    </button>
  );
});

export default Button;
