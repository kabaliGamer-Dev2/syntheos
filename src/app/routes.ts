import { useCallback, useEffect, useState } from "react";
import type { PageId } from "@/app/types";

export type { PageId };

export const PAGE_HASH: Record<PageId, string> = {
  landing: "#/",
  configure: "#/configure",
  ideas: "#/ideas",
  "deep-dive": "#/deep-dive",
  documents: "#/documents",
};

export const PAGE_TITLE: Record<PageId, string> = {
  landing: "Botanical Intelligence Atelier",
  configure: "Discovery & Configuration",
  ideas: "Three Ideas",
  "deep-dive": "Project Deep Dive",
  documents: "Documents & Agent",
};

const PAGE_ORDER: PageId[] = ["landing", "configure", "ideas", "deep-dive", "documents"];

/**
 * Maps a location hash to a page, or null for non-route hashes (in-page anchors
 * such as `#main-content` or `#stack`) so they never yank the visitor elsewhere.
 */
export function parsePage(hash: string): PageId | null {
  const cleaned = hash.replace(/^#\/?/, "").split("?")[0].split("/")[0].trim();
  if (cleaned.length === 0) return "landing";
  return PAGE_ORDER.find((page) => page === cleaned) ?? null;
}

export function useRoute(): { page: PageId; navigate: (page: PageId) => void } {
  const [page, setPage] = useState<PageId>(() =>
    typeof window === "undefined" ? "landing" : parsePage(window.location.hash) ?? "landing",
  );

  useEffect(() => {
    function sync() {
      const next = parsePage(window.location.hash);
      if (next) {
        setPage(next);
        return;
      }
      // A non-route hash (e.g. #stack reached with the browser Back button):
      // leave the landing page rendered only when we are actually on it.
      setPage((current) => (current === "landing" ? current : "landing"));
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    document.title = `SYNTH EOS — ${PAGE_TITLE[page]}`;
    // Instant reset: html has scroll-smooth, so a plain scrollTo(0, 0) would
    // animate the new page up from the previous scroll offset.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const heading = document.getElementById("main-content");
    heading?.focus({ preventScroll: true });
  }, [page]);

  const navigate = useCallback((next: PageId) => {
    const target = PAGE_HASH[next];
    if (window.location.hash === target) {
      setPage(next);
      return;
    }
    window.location.hash = target;
  }, []);

  return { page, navigate };
}

/** Anchor-friendly link handler: keeps real hrefs for accessibility/new-tab. */
export function onHashLink(event: React.MouseEvent<HTMLAnchorElement>, navigate: (page: PageId) => void, page: PageId): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  navigate(page);
}
