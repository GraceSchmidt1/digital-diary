"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from "react";
import type { PageItem, PhotoProps } from "@/lib/schema";
import { setPhotoProps } from "@/lib/editor/operations";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { themeToCssVars } from "@/lib/theme/tokens";
import { BACK_CARD, BACK_LINES, PhotoFront } from "@/components/items/items";
import { useEditor, useEditorContext } from "./EditorContext";

type Photo = Extract<PageItem, { type: "photo" }>;
type Back = PhotoProps["back"];

const LIFT_MS = 900;
const FLIP_DELAY_MS = 250;
const FLIP_MS = 750;
const EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";

interface Layout {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Transform that places the centred card exactly over the photo on its page. */
  onPage: string;
  frameUnit: string;
}

/** Where the enlarged card goes, and the transform that maps it back onto the page. */
function measure(item: Photo): Layout {
  const page = document
    .querySelector(`[data-editable-page="${item.pageId}"]`)
    ?.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const itemW = page ? item.w * page.width : 200;
  const itemH = page ? item.h * page.height : 150;
  const aspect = itemW / itemH;

  const width = Math.min(vw * 0.88, 640, vh * 0.6 * aspect);
  const height = width / aspect;
  const left = (vw - width) / 2;
  const top = Math.max(16, (vh - height) / 2 - 32);

  const cx = page ? page.left + (item.x + item.w / 2) * page.width : vw / 2;
  const cy = page ? page.top + (item.y + item.h / 2) * page.height : vh / 2;
  const dx = cx - (left + width / 2);
  const dy = cy - (top + height / 2);
  return {
    left,
    top,
    width,
    height,
    onPage: `translate(${dx}px, ${dy}px) rotate(${item.rotation}deg) scale(${itemW / width})`,
    frameUnit: `${width / (item.w * 100)}px`,
  };
}

const sameBack = (a: Back, b: Back) =>
  a.note === b.note &&
  (a.date ?? "") === (b.date ?? "") &&
  (a.location ?? "") === (b.location ?? "");

/** Lifts the selected photo off the page, turns it over, and lets you write on the back. */
export function PhotoFocus() {
  const focusId = useEditor((s) => s.focusId);
  const item = useEditor((s) => (focusId ? s.doc.items[focusId] : undefined));
  if (item?.type !== "photo") return null;
  return <FocusView key={item.id} item={item} />;
}

function FocusView({ item }: { item: Photo }) {
  const { store } = useEditorContext();
  const theme = useEditor((s) => s.doc.diary.theme);
  const image = useEditor((s) => s.images[item.props.imageId]);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [layout] = useState(() => measure(item));
  const [side, setSide] = useState<"front" | "back">("back");
  const [back, setBack] = useState<Back>(item.props.back);

  const card = useRef<HTMLDivElement>(null);
  const flipper = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLTextAreaElement>(null);
  const closing = useRef(false);

  // Lift: from its place on the page to the centre, turning over on the way.
  useLayoutEffect(() => {
    const fade = [{ opacity: 0 }, { opacity: 1 }];
    if (reduced) {
      card.current?.animate(fade, 250);
      backdrop.current?.animate(fade, 250);
    } else {
      card.current?.animate(
        [{ transform: layout.onPage }, { transform: "none" }],
        { duration: LIFT_MS, easing: EASE },
      );
      flipper.current?.animate(
        [{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }],
        {
          duration: FLIP_MS,
          delay: FLIP_DELAY_MS,
          easing: EASE,
          fill: "backwards",
        },
      );
      backdrop.current?.animate(fade, { duration: LIFT_MS / 2 });
    }
    const t = setTimeout(
      () => note.current?.focus({ preventScroll: true }),
      reduced ? 250 : LIFT_MS,
    );
    return () => clearTimeout(t);
  }, [layout, reduced]);

  async function close() {
    if (closing.current) return;
    closing.current = true;

    const s = store.getState();
    const clean: Back = {
      note: back.note,
      ...(back.date ? { date: back.date } : {}),
      ...(back.location?.trim() ? { location: back.location.trim() } : {}),
    };
    if (!sameBack(clean, item.props.back)) {
      s.commit((d) => setPhotoProps(d, item.id, { back: clean }));
    }

    // Set it back down on the page, face up.
    const opts = {
      duration: reduced ? 200 : LIFT_MS * 0.8,
      easing: EASE,
      fill: "forwards" as const,
    };
    const fadeOut = [{ opacity: 1 }, { opacity: 0 }];
    backdrop.current?.animate(fadeOut, opts);
    const landing = reduced
      ? card.current?.animate(fadeOut, opts)
      : card.current?.animate(
          [{ transform: "none" }, { transform: measure(item).onPage }],
          opts,
        );
    if (!reduced) {
      flipper.current?.animate(
        [
          { transform: side === "back" ? "rotateY(180deg)" : "rotateY(0deg)" },
          { transform: "rotateY(0deg)" },
        ],
        { ...opts, duration: FLIP_MS * 0.8 },
      );
    }
    await landing?.finished.catch(() => undefined);

    s.setFocusId(null);
    document
      .querySelector<HTMLElement>(`[data-item-id="${item.id}"]`)
      ?.focus({ preventScroll: true });
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      void close();
    }
  }

  const cardStyle = {
    ...themeToCssVars(theme),
    "--frame-unit": layout.frameUnit,
    left: layout.left,
    top: layout.top,
    width: layout.width,
    height: layout.height,
  } as CSSProperties;
  const face = "absolute inset-0 [backface-visibility:hidden]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Back of photo"
      className="fixed inset-0 z-[30000]"
      onKeyDown={onKeyDown}
    >
      <div
        ref={backdrop}
        className="absolute inset-0 bg-stone-900/25 backdrop-blur-md"
        onClick={() => void close()}
      />

      <div ref={card} className="absolute" style={cardStyle}>
        <div className="h-full w-full [perspective:1600px]">
          <div
            ref={flipper}
            className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none"
            style={{
              transform: side === "back" ? "rotateY(180deg)" : undefined,
            }}
          >
            <div className={face} aria-hidden={side !== "front"}>
              <PhotoFront props={item.props} src={image?.url} />
            </div>
            <div
              className={`${face} [transform:rotateY(180deg)]`}
              aria-hidden={side !== "back"}
            >
              <BackEditor back={back} onChange={setBack} noteRef={note} />
            </div>
          </div>
        </div>
      </div>

      <div
        className="absolute flex w-full justify-center gap-3"
        style={{ top: layout.top + layout.height + 20 }}
      >
        <button
          type="button"
          onClick={() => setSide((v) => (v === "back" ? "front" : "back"))}
          className="rounded-full bg-white px-5 py-2 text-sm shadow-md hover:bg-stone-100"
        >
          Turn over
        </button>
        <button
          type="button"
          onClick={() => void close()}
          className="rounded-full bg-stone-900 px-5 py-2 text-sm text-white shadow-md hover:bg-stone-700"
        >
          Done
        </button>
      </div>
    </div>
  );
}

/** The back of the card as a form. Text sizes match the on-page back (relative to the card). */
function BackEditor({
  back,
  onChange,
  noteRef,
}: {
  back: Back;
  onChange: (back: Back) => void;
  noteRef: RefObject<HTMLTextAreaElement | null>;
}) {
  // iOS zooms into inputs smaller than 16px, so fields never go below that.
  const field = "bg-transparent outline-none placeholder:text-[#3b2f2f]/40";
  return (
    <div className={BACK_CARD}>
      <div
        className="flex h-full flex-col gap-[3cqw] p-[6%]"
        style={BACK_LINES}
      >
        <textarea
          ref={noteRef}
          aria-label="Note"
          placeholder="Write on the back…"
          value={back.note}
          onChange={(e) => onChange({ ...back, note: e.target.value })}
          className={`${field} min-h-0 flex-1 resize-none`}
          style={{
            fontFamily: "var(--font-handwriting)",
            fontSize: "max(16px, 7cqw)",
            lineHeight: "9cqw",
          }}
        />
        <div
          className="flex flex-wrap items-end gap-[4cqw]"
          style={{ fontSize: "max(16px, 4.5cqw)" }}
        >
          <label className="flex min-w-0 flex-1 flex-col">
            <span className="text-[0.7em] opacity-60">Place</span>
            <input
              value={back.location ?? ""}
              onChange={(e) => onChange({ ...back, location: e.target.value })}
              placeholder="Where was this?"
              className={`${field} border-b border-[#3b2f2f]/30`}
            />
          </label>
          <label className="flex flex-col">
            <span className="text-[0.7em] opacity-60">Date</span>
            <input
              type="date"
              value={back.date ?? ""}
              onChange={(e) => onChange({ ...back, date: e.target.value })}
              className={`${field} border-b border-[#3b2f2f]/30`}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
