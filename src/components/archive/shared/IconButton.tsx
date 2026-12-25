import type { ButtonHTMLAttributes, ReactNode } from "react";
import Tooltip from "@/components/archive/shared/Tooltip";

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Accessible name — required so no icon-only control is unnamed. */
  label: string;
  icon: ReactNode;
  size?: "sm" | "md";
  variant?: "ghost" | "secondary" | "danger" | "on-emphasis";
  tooltip?: boolean;
}

/** Square icon-only control: visual box 32/40px, ≥44px hit area on coarse pointers. */
export default function IconButton({
  label,
  icon,
  size = "md",
  variant = "ghost",
  tooltip = true,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  const classes = ["if-iconbtn", `if-iconbtn--${variant}`, `if-iconbtn--${size}`, className ?? ""]
    .filter(Boolean)
    .join(" ");
  const button = (
    <button type={type} className={classes} aria-label={label} title={tooltip ? undefined : label} {...rest}>
      {icon}
    </button>
  );
  return tooltip ? <Tooltip label={label}>{button}</Tooltip> : button;
}
