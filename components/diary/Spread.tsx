"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Page, PageSize } from "@/lib/schema";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { PAGE_ASPECT } from "@/lib/theme/tokens";

interface SpreadProps {
  pages: Page[];
  pageSize: PageSize;
  /** Index of the current page. */
  index: number;
  onIndexChange: (index: number) => void;
  renderPage: (page: Page) => ReactNode;
  /** Vertical space taken by surrounding UI, so the spread fits the viewport. */
  reservedHeight?: string;
}

/** Two-page spread on desktop, single page on mobile. Sized to fit the viewport with CSS only. */
export function Spread({
  pages,
  pageSize,
  index,
  onIndexChange,
  renderPage,
  reservedHeight = "10rem",
}: SpreadProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const perView = isDesktop ? 2 : 1;

  // On desktop, spreads always start on an even page (pages 1–2, 3–4, …).
  const start = isDesktop ? index - (index % 2) : index;
  const visible = pages.slice(start, start + perView);
  const last = Math.min(start + perView, pages.length);

  const style = {
    "--page-ratio": PAGE_ASPECT[pageSize],
    width: `min(100%, calc((100dvh - ${reservedHeight}) * var(--page-ratio) * ${perView}))`,
  } as CSSProperties;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full" style={style}>
        {Array.from({ length: perView }, (_, i) => {
          const page = visible[i];
          return (
            <div key={page?.id ?? `empty-${i}`} className="flex-1">
              {page && renderPage(page)}
            </div>
          );
        })}
      </div>

      <nav className="flex items-center gap-4 text-sm" aria-label="Pages">
        <button
          type="button"
          className="rounded-full border px-4 py-1.5 disabled:opacity-40"
          onClick={() => onIndexChange(Math.max(0, start - perView))}
          disabled={start === 0}
        >
          ← Prev
        </button>
        <span aria-live="polite">
          {start + 1 === last ? `Page ${last}` : `Pages ${start + 1}–${last}`}{" "}
          of {pages.length}
        </span>
        <button
          type="button"
          className="rounded-full border px-4 py-1.5 disabled:opacity-40"
          onClick={() => onIndexChange(start + perView)}
          disabled={last >= pages.length}
        >
          Next →
        </button>
      </nav>
    </div>
  );
}
