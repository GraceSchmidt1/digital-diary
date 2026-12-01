"use client";

import { useState, type CSSProperties } from "react";
import type { PageSize, Theme } from "@/lib/schema";
import type { PageWithItems } from "@/lib/hooks/useDiary";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { PAGE_ASPECT } from "@/lib/theme/tokens";
import { PageRenderer } from "./PageRenderer";

interface SpreadProps {
  pages: PageWithItems[];
  theme: Theme;
  pageSize: PageSize;
  imageUrls: Record<string, string>;
}

/** Two-page spread on desktop, single page on mobile. Sized to fit the viewport with CSS only. */
export function Spread({ pages, theme, pageSize, imageUrls }: SpreadProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const perView = isDesktop ? 2 : 1;
  const [index, setIndex] = useState(0);

  // On desktop, spreads always start on an even page (pages 1–2, 3–4, …).
  const start = isDesktop ? index - (index % 2) : index;
  const visible = pages.slice(start, start + perView);
  const last = Math.min(start + perView, pages.length);

  const style = {
    "--page-ratio": PAGE_ASPECT[pageSize],
    width: `min(100%, calc((100dvh - 10rem) * var(--page-ratio) * ${perView}))`,
  } as CSSProperties;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full" style={style}>
        {Array.from({ length: perView }, (_, i) => {
          const entry = visible[i];
          return (
            <div key={entry?.page.id ?? `empty-${i}`} className="flex-1">
              {entry && (
                <PageRenderer
                  page={entry.page}
                  items={entry.items}
                  theme={theme}
                  pageSize={pageSize}
                  imageUrls={imageUrls}
                />
              )}
            </div>
          );
        })}
      </div>

      <nav className="flex items-center gap-4 text-sm" aria-label="Pages">
        <button
          type="button"
          className="rounded-full border px-4 py-1.5 disabled:opacity-40"
          onClick={() => setIndex(Math.max(0, start - perView))}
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
          onClick={() => setIndex(start + perView)}
          disabled={last >= pages.length}
        >
          Next →
        </button>
      </nav>
    </div>
  );
}
