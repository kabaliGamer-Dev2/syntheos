import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";

/**
 * SelectMenu — a custom listbox dropdown that replaces the native <select>
 * menu so the options panel matches the atelier UI. The panel is rendered in a
 * portal with fixed positioning so overflow-hidden ancestors (e.g. the custom
 * tech composer) can never clip or cover it; it flips upward near the bottom
 * edge of the viewport.
 *
 * Keyboard accessible (combobox pattern): Arrow keys move the active option,
 * Enter/Space chooses, Escape closes and returns focus to the trigger, outside
 * click closes.
 */

export interface SelectMenuOption {
  value: string;
  label: string;
}

interface SelectMenuProps {
  value: string;
  options: SelectMenuOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  variant?: "field" | "compact";
  align?: "left" | "right";
  className?: string;
}

interface PanelPosition {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  width?: number;
  maxHeight: number;
}

export function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder = "Select…",
  variant = "field",
  align = "left",
  className = "",
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [panelPos, setPanelPos] = useState<PanelPosition | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;
  const field = variant === "field";

  const measure = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const margin = 12;
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const estimatedHeight = Math.min(options.length * 42 + 16, 320);
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
    const next: PanelPosition = {
      maxHeight: Math.max(140, Math.min(320, openUp ? spaceAbove : spaceBelow)),
    };
    if (openUp) next.bottom = window.innerHeight - rect.top + gap;
    else next.top = rect.bottom + gap;
    if (field) {
      next.left = Math.max(margin, rect.left);
      next.width = rect.width;
    } else if (align === "right") {
      next.right = Math.max(margin, window.innerWidth - rect.right);
    } else {
      next.left = Math.max(margin, rect.left);
    }
    setPanelPos(next);
  }, [align, field, options.length]);

  const openMenu = () => {
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    measure();
    setOpen(true);
  };

  const closeMenu = (refocus = false) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  const choose = (option: SelectMenuOption) => {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  useLayoutEffect(() => {
    if (!open) return;
    measure();
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onReflow = () => measure();
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow, true);
    };
  }, [open, measure]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((index) => (index + 1) % options.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((index) => (index - 1 + options.length) % options.length);
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (options[active]) choose(options[active]);
        break;
      case "Escape":
        event.preventDefault();
        closeMenu(true);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  };

  const panelStyle: CSSProperties | undefined = panelPos
    ? {
        position: "fixed",
        top: panelPos.top,
        bottom: panelPos.bottom,
        left: panelPos.left,
        right: panelPos.right,
        width: panelPos.width,
        maxHeight: panelPos.maxHeight,
      }
    : undefined;

  return (
    <div
      ref={rootRef}
      onKeyDown={onKeyDown}
      className={"select-menu relative " + (field ? "w-full " : "inline-flex ") + className}
    >
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={
          field
            ? "flex h-12 w-full items-center justify-between gap-3 rounded-xl border bg-[#FCFAF4] pl-4 pr-3.5 text-left font-body text-[14px] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 " +
              (open ? "border-primary ring-2 ring-primary/15 " : "border-deep-forest/12 hover:border-deep-forest/25 ") +
              (selected ? "text-deep-forest" : "text-muted-forest/80")
            : "inline-flex h-8 items-center gap-1.5 rounded-lg border bg-warm-white/70 px-2.5 font-body text-[12.5px] font-medium text-deep-forest transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 " +
              (open
                ? "border-primary/45 bg-warm-white ring-2 ring-primary/12"
                : "border-deep-forest/12 hover:border-deep-forest/30 hover:bg-warm-white")
        }
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <Icon
          name="chevron-down"
          className={
            "shrink-0 text-muted-forest transition-transform duration-200 " +
            (field ? "w-4 h-4" : "w-3.5 h-3.5") +
            (open ? " rotate-180" : "")
          }
          strokeWidth={2}
        />
      </button>

      {open && panelStyle
        ? createPortal(
            <ul
              ref={panelRef}
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              style={panelStyle}
              className={
                "select-menu__panel z-[100] m-0 list-none overflow-y-auto rounded-xl border border-deep-forest/12 bg-warm-white p-1.5 shadow-[0_24px_55px_-26px_rgba(20,41,27,0.5)] " +
                (field ? "" : "min-w-[176px]")
              }
            >
              {options.map((option, index) => {
                const isSelected = option.value === value;
                const isActive = index === active;
                return (
                  <li key={option.value} role="none">
                    <button
                      type="button"
                      id={`${listId}-opt-${index}`}
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={-1}
                      onPointerEnter={() => setActive(index)}
                      onClick={() => choose(option)}
                      className={
                        "flex w-full items-center justify-between gap-3 rounded-lg text-left transition-colors duration-100 " +
                        (field ? "px-3 py-2.5 font-body text-[13.5px] " : "px-2.5 py-2 font-body text-[12.5px] ") +
                        (isActive ? "bg-pale-sage/60 " : "") +
                        (isSelected ? "font-semibold text-deep-forest" : "text-deep-forest/85")
                      }
                    >
                      <span className="truncate">{option.label}</span>
                      {isSelected ? (
                        <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#A3C962] text-deep-forest">
                          <Icon name="check" className="w-3 h-3" strokeWidth={2.75} />
                        </span>
                      ) : (
                        <span className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>,
            document.body,
          )
        : null}
    </div>
  );
}

export default SelectMenu;
