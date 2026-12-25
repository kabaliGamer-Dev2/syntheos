import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { Icon } from "@/components/Icon";

/**
 * ArrowFillButton — adapted from the Hyperiux Vault ArrowFillButton
 * (https://vault.hyperiux.com). A pill CTA whose circular arrow orb expands to
 * flood the whole button on hover (or press on compact/touch layouts), revealing
 * a colour-inverted label via a matching clip-path while the arrow swaps in.
 *
 * Ported to this project's CSS-variable + stylesheet approach and sized for the
 * marketing header. Colours default to the SYNTH EOS palette.
 */

const COMPACT_LAYOUT_BREAKPOINT = 1280;
const ANIMATION_DURATION_MS = 450;

export interface ArrowFillButtonOwnProps {
  btnText?: string;
  href?: string;
  bgColor?: string;
  textColor?: string;
  fillBgColor?: string;
  fillTextColor?: string;
  hoverFillBgColor?: string;
  hoverFillTextColor?: string;
  arrowColor?: string;
  hoverArrowColor?: string;
  animationDuration?: number;
  fillOnHover?: boolean;
}

export type ArrowFillButtonProps = ArrowFillButtonOwnProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof ArrowFillButtonOwnProps>;

export function ArrowFillButton({
  btnText = "Open Studio",
  href = "#",
  className = "",
  bgColor = "#14291B",
  textColor = "#F5F3ED",
  fillBgColor = "#A3C962",
  fillTextColor = "#14291B",
  hoverFillBgColor = "#A3C962",
  hoverFillTextColor = "#14291B",
  arrowColor,
  hoverArrowColor,
  animationDuration = ANIMATION_DURATION_MS,
  fillOnHover = true,
  ...props
}: ArrowFillButtonProps) {
  const [isReady, setIsReady] = useState(false);
  const [isCompactLayout, setIsCompactLayout] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const releaseTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setIsReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia(`(max-width: ${COMPACT_LAYOUT_BREAKPOINT - 1}px)`);

    const syncCompactLayout = (event: MediaQueryList | MediaQueryListEvent) => {
      const matches = event.matches;
      setIsCompactLayout(matches);
      if (!matches) setIsPressed(false);
    };

    syncCompactLayout(mediaQuery);
    mediaQuery.addEventListener("change", syncCompactLayout);
    return () => mediaQuery.removeEventListener("change", syncCompactLayout);
  }, []);

  useEffect(
    () => () => {
      if (releaseTimeoutRef.current) window.clearTimeout(releaseTimeoutRef.current);
    },
    [],
  );

  const clearPressedState = () => {
    if (releaseTimeoutRef.current) window.clearTimeout(releaseTimeoutRef.current);
    releaseTimeoutRef.current = window.setTimeout(() => {
      setIsPressed(false);
      releaseTimeoutRef.current = null;
    }, animationDuration);
  };

  const handlePointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
    props.onPointerDown?.(event);
    if (!isCompactLayout || event.pointerType === "mouse") return;
    if (releaseTimeoutRef.current) {
      window.clearTimeout(releaseTimeoutRef.current);
      releaseTimeoutRef.current = null;
    }
    setIsPressed(true);
  };

  const handlePointerUp = (event: PointerEvent<HTMLAnchorElement>) => {
    props.onPointerUp?.(event);
    if (!isCompactLayout || event.pointerType === "mouse") return;
    clearPressedState();
  };

  const handlePointerCancel = (event: PointerEvent<HTMLAnchorElement>) => {
    props.onPointerCancel?.(event);
    if (!isCompactLayout || event.pointerType === "mouse") return;
    clearPressedState();
  };

  const style = {
    "--afb-bg": bgColor,
    "--afb-text": textColor,
    "--afb-fill-bg": fillBgColor,
    "--afb-fill-text": fillTextColor,
    "--afb-fill-bg-hover": hoverFillBgColor,
    "--afb-fill-text-hover": hoverFillTextColor,
    "--afb-arrow": arrowColor || fillTextColor,
    "--afb-arrow-hover": hoverArrowColor || hoverFillTextColor,
    "--afb-duration": `${animationDuration}ms`,
    visibility: isReady ? "visible" : "hidden",
  } as CSSProperties & Record<string, string | number>;

  const readyClass = isReady ? "afb--ready" : "";

  return (
    <a
      href={href}
      {...props}
      data-pressed={isPressed ? "true" : "false"}
      data-fill={fillOnHover ? "true" : "false"}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className={`afb ${readyClass} ${className}`}
      style={style}
    >
      <span className="afb__label">{btnText}</span>

      <span aria-hidden="true" className={`afb__fill ${readyClass}`} />

      <span aria-hidden="true" className={`afb__reveal ${readyClass}`}>
        <span className="afb__reveal-text">{btnText}</span>
      </span>

      <span aria-hidden="true" className={`afb__circle ${readyClass}`}>
        <Icon name="arrow-right" className="afb__arrow afb__arrow--rest" strokeWidth={1.8} />
        <Icon name="arrow-right" className="afb__arrow afb__arrow--in" strokeWidth={1.8} />
      </span>
    </a>
  );
}

export default ArrowFillButton;
