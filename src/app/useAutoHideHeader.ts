import { useEffect, useState } from "react";

/**
 * Auto-hide navigation: the header slides away while the page moves down and
 * returns as soon as the user scrolls up (or reaches the top). Shared by the
 * landing header and the workspace stage header so both feel identical.
 */
export function useAutoHideHeader(): boolean {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY;

      if (y < 24) {
        setHidden(false);
      } else if (delta > 8) {
        setHidden(true);
      } else if (delta < -8) {
        setHidden(false);
      }

      lastY = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return hidden;
}
