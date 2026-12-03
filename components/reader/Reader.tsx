"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Cover } from "@/components/diary/Cover";
import { PageRenderer } from "@/components/diary/PageRenderer";
import type { ImageMap } from "@/lib/images/types";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import {
  leafKeyframes,
  readerViews,
  turnBetween,
  type Face,
  type Turn,
} from "@/lib/reader/views";
import type { Diary, Page, PageItem } from "@/lib/schema";
import { PAGE_ASPECT } from "@/lib/theme/tokens";

const TURN_MS = 800;
const SWIPE_PX = 50;

interface ReaderProps {
  diary: Diary;
  pages: Page[];
  items: PageItem[];
  images: ImageMap;
  /** Shown above the book (title, mode toggle, share…). */
  header?: ReactNode;
}

/**
 * Read mode: the diary as a book with page turns (a crossfade with reduced motion).
 * Nothing is editable, but photos can be turned over by tapping them.
 */
export function Reader({ diary, pages, items, images, header }: ReaderProps) {
  const twoUp = useMediaQuery("(min-width: 768px)");
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const views = useMemo(
    () => readerViews(pages.length, twoUp),
    [pages.length, twoUp],
  );
  const [view, setView] = useState(0);
  const [turn, setTurn] = useState<(Turn & { to: number }) | null>(null);
  // Flips made while reading. They aren't saved.
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const stage = useRef<HTMLDivElement>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; swiped: boolean }>({ x: 0, swiped: false });

  const current = Math.min(view, views.length - 1);

  const itemsByPage = useMemo(() => {
    const map = new Map<string, PageItem[]>();
    for (const item of items) {
      const shown =
        item.type === "photo" && flipped[item.id] !== undefined
          ? { ...item, props: { ...item.props, flipped: flipped[item.id]! } }
          : item;
      map.set(item.pageId, [...(map.get(item.pageId) ?? []), shown]);
    }
    return map;
  }, [items, flipped]);

  const flipPhoto = useCallback(
    (id: string) => {
      if (swipe.current.swiped) return;
      const item = items.find((i) => i.id === id);
      if (item?.type !== "photo") return;
      setFlipped((f) => ({ ...f, [id]: !(f[id] ?? item.props.flipped) }));
    },
    [items],
  );

  const go = useCallback(
    (dir: 1 | -1) => {
      const to = current + dir;
      if (turn || to < 0 || to >= views.length) return;
      if (reduced) {
        setView(to);
        stage.current?.animate([{ opacity: 0 }, { opacity: 1 }], 250);
        return;
      }
      setTurn({ ...turnBetween(views[current]!, views[to]!, dir), to });
    },
    [current, turn, views, reduced],
  );

  // Run the leaf animation, then land on the new view.
  useLayoutEffect(() => {
    if (!turn || !leaf.current) return;
    const animation = leaf.current.animate(leafKeyframes(turn), {
      duration: TURN_MS,
      easing: "cubic-bezier(0.45, 0, 0.25, 1)",
      fill: "forwards",
    });
    animation.finished
      .then(() => {
        setView(turn.to);
        setTurn(null);
      })
      .catch(() => {}); // cancelled on unmount
    return () => animation.cancel();
  }, [turn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const ratio = PAGE_ASPECT[diary.pageSize];
  const renderFace = (face: Face) => {
    if (!face) return <div style={{ aspectRatio: String(ratio) }} />;
    if (face.kind === "cover") return <Cover diary={diary} />;
    const page = pages[face.index]!;
    return (
      <PageRenderer
        page={page}
        items={itemsByPage.get(page.id) ?? []}
        theme={diary.theme}
        pageSize={diary.pageSize}
        images={images}
        onPhotoClick={flipPhoto}
      />
    );
  };

  const shown = turn ? turn.base : views[current]!;
  const perView = shown.length;
  const bookStyle = {
    width: `min(100%, calc((100dvh - 9rem) * ${ratio} * ${perView}))`,
  } as CSSProperties;

  const leafStyle: CSSProperties = turn
    ? {
        zIndex: 10,
        left: turn.side === "right" ? "50%" : 0,
        width: turn.side === "full" ? "100%" : "50%",
        transformOrigin: turn.side === "left" ? "right center" : "left center",
        transform:
          turn.side === "full" && turn.dir === -1
            ? "rotateY(-180deg)"
            : undefined,
      }
    : {};
  const faceClass = "absolute inset-0 [backface-visibility:hidden]";

  const label = (face: Face | undefined) =>
    face?.kind === "page" ? face.index + 1 : null;
  const numbers = views[current]!.map(label).filter((n) => n !== null);
  const position =
    numbers.length === 0
      ? "Cover"
      : numbers.length === 1
        ? `Page ${numbers[0]} of ${pages.length}`
        : `Pages ${numbers[0]}–${numbers[1]} of ${pages.length}`;

  return (
    <main className="flex flex-1 flex-col items-center gap-3 p-3 sm:p-4">
      {header && <div className="w-full">{header}</div>}

      <div
        ref={stage}
        className="relative flex w-full touch-pan-y [perspective:2400px]"
        style={bookStyle}
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, swiped: false };
        }}
        onPointerUp={(e) => {
          const dx = e.clientX - swipe.current.x;
          if (Math.abs(dx) > SWIPE_PX) {
            swipe.current.swiped = true;
            go(dx < 0 ? 1 : -1);
          }
        }}
      >
        {shown.map((face, i) => (
          <div key={i} className="flex-1">
            {renderFace(face)}
          </div>
        ))}

        {turn && (
          <div
            ref={leaf}
            className="pointer-events-none absolute top-0 bottom-0 [transform-style:preserve-3d]"
            style={leafStyle}
            aria-hidden
          >
            {/* rotateY(0) makes the front its own 3D layer, so it hides as a whole past 90°. */}
            <div className={faceClass} style={{ transform: "rotateY(0deg)" }}>
              {renderFace(turn.front)}
            </div>
            {turn.back !== null && (
              <div
                className={faceClass}
                style={{ transform: "rotateY(180deg)" }}
              >
                {renderFace(turn.back)}
              </div>
            )}
          </div>
        )}
      </div>

      <nav className="flex items-center gap-4 text-sm" aria-label="Pages">
        <button
          type="button"
          className="rounded-full border px-4 py-1.5 disabled:opacity-40"
          onClick={() => go(-1)}
          disabled={current === 0}
        >
          ← Prev
        </button>
        <span aria-live="polite">{position}</span>
        <button
          type="button"
          className="rounded-full border px-4 py-1.5 disabled:opacity-40"
          onClick={() => go(1)}
          disabled={current >= views.length - 1}
        >
          Next →
        </button>
      </nav>
    </main>
  );
}
