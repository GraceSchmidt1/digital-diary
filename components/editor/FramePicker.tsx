"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { PageItem } from "@/lib/schema";
import { setPhotoProps } from "@/lib/editor/operations";
import { PAGE_ASPECT, themeToCssVars } from "@/lib/theme/tokens";
import { FRAMES, getFrame } from "@/components/frames/registry";
import { PhotoItem } from "@/components/items/items";
import { useEditor, useEditorContext } from "./EditorContext";

const TILE_PX = 56;

type Photo = Extract<PageItem, { type: "photo" }>;

/** Popover grid previewing the selected photo in every frame. */
export function FramePicker({ item }: { item: Photo }) {
  const { store } = useEditorContext();
  const diary = useEditor((s) => s.doc.diary);
  const image = useEditor((s) => s.images[item.props.imageId]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  // Tiles match the photo's on-page shape, and frame details are scaled
  // as if the tile were the photo on its page.
  const aspect = (item.w / item.h) * PAGE_ASPECT[diary.pageSize];
  const tile: CSSProperties = {
    ...themeToCssVars(diary.theme),
    "--frame-unit": `${TILE_PX / (item.w * 100)}px`,
    width: aspect >= 1 ? TILE_PX : TILE_PX * aspect,
    height: aspect >= 1 ? TILE_PX / aspect : TILE_PX,
  } as CSSProperties;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="min-h-9 rounded-md border bg-white px-2.5 text-sm hover:bg-stone-100"
      >
        Frame: {getFrame(item.props.frameId).name} ▾
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Frames"
          className="absolute top-full left-0 z-[20000] mt-1 grid w-max grid-cols-3 gap-2 sm:grid-cols-5 rounded-lg border bg-white p-3 shadow-xl"
        >
          {FRAMES.map((frame) => (
            <button
              key={frame.id}
              type="button"
              role="menuitemradio"
              aria-checked={frame.id === item.props.frameId}
              onClick={() => {
                store
                  .getState()
                  .commit((d) =>
                    setPhotoProps(d, item.id, { frameId: frame.id }),
                  );
                setOpen(false);
              }}
              className="flex flex-col items-center gap-1 rounded p-1.5 text-[10px] hover:bg-stone-100 aria-checked:bg-sky-50 aria-checked:ring-2 aria-checked:ring-sky-500"
            >
              <div className="flex size-14 items-center justify-center">
                <div style={tile}>
                  <PhotoItem
                    props={{ ...item.props, frameId: frame.id }}
                    src={image?.url}
                  />
                </div>
              </div>
              {frame.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
