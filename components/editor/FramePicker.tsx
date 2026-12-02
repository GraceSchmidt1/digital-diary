"use client";

import type { CSSProperties } from "react";
import type { PageItem } from "@/lib/schema";
import { setPhotoProps } from "@/lib/editor/operations";
import { PAGE_ASPECT, themeToCssVars } from "@/lib/theme/tokens";
import { FRAMES, getFrame } from "@/components/frames/registry";
import { PhotoFront } from "@/components/items/items";
import { useEditor, useEditorContext } from "./EditorContext";
import { Popover } from "./Popover";

const TILE_PX = 56;

type Photo = Extract<PageItem, { type: "photo" }>;

/** Popover grid previewing the selected photo in every frame. */
export function FramePicker({ item }: { item: Photo }) {
  const { store } = useEditorContext();
  const diary = useEditor((s) => s.doc.diary);
  const image = useEditor((s) => s.images[item.props.imageId]);

  // Tiles match the photo's on-page shape, and frame details are scaled
  // as if the tile were the photo on its page.
  const aspect = (item.w / item.h) * PAGE_ASPECT[diary.pageSize];
  const tile = {
    ...themeToCssVars(diary.theme),
    "--frame-unit": `${TILE_PX / (item.w * 100)}px`,
    width: aspect >= 1 ? TILE_PX : TILE_PX * aspect,
    height: aspect >= 1 ? TILE_PX / aspect : TILE_PX,
  } as CSSProperties;

  return (
    <Popover
      label={`Frame: ${getFrame(item.props.frameId).name} ▾`}
      panelLabel="Frames"
    >
      {(close) =>
        FRAMES.map((frame) => (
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
              close();
            }}
            className="flex flex-col items-center gap-1 rounded p-1.5 text-[10px] hover:bg-stone-100 aria-checked:bg-sky-50 aria-checked:ring-2 aria-checked:ring-sky-500"
          >
            <div className="flex size-14 items-center justify-center">
              <div style={tile}>
                <PhotoFront
                  props={{ ...item.props, frameId: frame.id }}
                  src={image?.url}
                />
              </div>
            </div>
            {frame.name}
          </button>
        ))
      }
    </Popover>
  );
}
