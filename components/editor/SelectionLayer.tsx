"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { PageItem, PhotoProps } from "@/lib/schema";
import { panCrop } from "@/lib/editor/crop";
import {
  moveBox,
  NO_GUIDES,
  pickBox,
  resizeBox,
  rotateBox,
  snapBox,
  type Box,
  type Guides,
} from "@/lib/editor/geometry";
import {
  setItemBox,
  setPhotoProps,
  type PlaceTarget,
} from "@/lib/editor/operations";
import { pickPhotoFiles } from "@/lib/editor/pickFiles";
import { uploadPhotos } from "@/lib/editor/upload";
import { useEditor, useEditorContext } from "./EditorContext";

type Mode = "move" | "resize" | "rotate" | "pan";

interface Gesture {
  mode: Mode;
  id: string;
  startX: number;
  startY: number;
  box: Box;
  rect: DOMRect;
  /** Photo crop at the start, for panning. */
  crop?: PhotoProps["crop"];
  moved: boolean;
  longPress?: ReturnType<typeof setTimeout>;
}

const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE_PX = 6;

const HANDLE =
  "absolute size-5 rounded-full border-2 border-sky-500 bg-white shadow touch-none pointer-coarse:size-8";

/**
 * Transparent hit boxes over each item, plus handles for the selected one.
 * Uses Pointer Events, so mouse, pen and touch all work the same way.
 */
export function SelectionLayer({
  pageId,
  items,
}: {
  pageId: string;
  items: PageItem[];
}) {
  const { store } = useEditorContext();
  const selectedId = useEditor((s) => s.selectedId);
  const cropId = useEditor((s) => s.cropId);
  const layerRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  /** Whether the last pointer gesture was a drag (so its click isn't a tap). */
  const lastDragged = useRef(false);
  const [guides, setGuides] = useState<Guides>(NO_GUIDES);

  function selectItem(item: PageItem) {
    const s = store.getState();
    s.select(item.id);
    const index = s.doc.pages.findIndex((p) => p.id === pageId);
    if (index >= 0) s.setPageIndex(index);
  }

  function start(e: PointerEvent, item: PageItem, mode: Mode) {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.stopPropagation();
    selectItem(item);
    e.currentTarget.setPointerCapture(e.pointerId);
    const cropping = item.id === store.getState().cropId;
    const g: Gesture = {
      mode: cropping && mode === "move" ? "pan" : mode,
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      box: pickBox(item),
      rect,
      crop: item.type === "photo" ? item.props.crop : undefined,
      moved: false,
    };
    // Long-press a photo on touch to crop it (double-click does the same with a mouse).
    if (
      g.mode === "move" &&
      item.type === "photo" &&
      e.pointerType !== "mouse"
    ) {
      g.longPress = setTimeout(() => {
        if (gesture.current !== g || g.moved) return;
        end();
        lastDragged.current = true; // a long-press isn't a tap
        store.getState().setCropId(item.id);
      }, LONG_PRESS_MS);
    }
    gesture.current = g;
    store.getState().beginGesture();
  }

  /**
   * Empty slots and sample placeholders are filled by tapping them: the photo
   * picker opens and the chosen photo takes their place.
   */
  function fillTarget(item: PageItem): PlaceTarget | undefined {
    if (item.type === "slot") return { slotId: item.id };
    const image =
      item.type === "photo"
        ? store.getState().images[item.props.imageId]
        : undefined;
    return image?.placeholder ? { photoId: item.id } : undefined;
  }

  function fill(target: PlaceTarget) {
    pickPhotoFiles((files) => void uploadPhotos(store, files, pageId, target), {
      multiple: false,
    });
  }

  function move(e: PointerEvent) {
    const g = gesture.current;
    if (!g) return;
    const { snap, lockAspect } = store.getState();
    const page = { width: g.rect.width, height: g.rect.height };
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (!g.moved && Math.hypot(dx, dy) > MOVE_TOLERANCE_PX) {
      g.moved = true;
      clearTimeout(g.longPress);
    }

    if (g.mode === "pan") {
      const item = store.getState().doc.items[g.id];
      const image =
        item?.type === "photo"
          ? store.getState().images[item.props.imageId]
          : undefined;
      if (!g.crop || !image) return;
      // The frame's padding is ignored, so panning is slightly faster than the finger. Fine for now.
      const frame = {
        width: g.box.w * page.width,
        height: g.box.h * page.height,
      };
      const crop = panCrop(g.crop, dx, dy, frame, image.width / image.height);
      store.getState().live((d) => setPhotoProps(d, g.id, { crop }));
      return;
    }

    let box: Box;
    let nextGuides = NO_GUIDES;
    if (g.mode === "move") {
      box = moveBox(g.box, dx, dy, page);
      if (snap) ({ box, guides: nextGuides } = snapBox(box));
    } else if (g.mode === "resize") {
      // Shift flips the aspect-ratio lock for this drag.
      box = resizeBox(g.box, dx, dy, page, lockAspect !== e.shiftKey);
    } else {
      const pointer = { x: e.clientX - g.rect.left, y: e.clientY - g.rect.top };
      box = rotateBox(g.box, pointer, page, e.shiftKey);
    }

    setGuides(nextGuides);
    store.getState().live((d) => setItemBox(d, g.id, box));
  }

  function end() {
    if (!gesture.current) return;
    clearTimeout(gesture.current.longPress);
    lastDragged.current = gesture.current.moved;
    gesture.current = null;
    setGuides(NO_GUIDES);
    store.getState().endGesture();
  }

  return (
    <div
      ref={layerRef}
      className="absolute inset-0"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) store.getState().select(null);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {items.map((item) => {
        const selected = item.id === selectedId;
        const cropping = item.id === cropId;
        return (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            aria-label={
              item.type === "slot"
                ? "Empty photo slot, press to add a photo"
                : fillTarget(item)
                  ? "Sample photo, press to replace it with yours"
                  : `${item.type} item`
            }
            aria-pressed={selected}
            className={`absolute touch-none outline-offset-2 focus-visible:outline-2 focus-visible:outline-sky-500 ${
              cropping
                ? "cursor-grab outline-2 outline-dashed outline-amber-500"
                : selected
                  ? "cursor-move outline-2 outline-sky-500"
                  : "cursor-move"
            }`}
            style={{
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              width: `${item.w * 100}%`,
              height: `${item.h * 100}%`,
              transform: `rotate(${item.rotation}deg)`,
              zIndex: item.z,
            }}
            onPointerDown={(e) => start(e, item, "move")}
            onFocus={() => selectItem(item)}
            onClick={() => {
              const target = fillTarget(item);
              if (target && !lastDragged.current) fill(target);
            }}
            onKeyDown={(e) => {
              const target = fillTarget(item);
              if (target && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                fill(target);
              }
            }}
            onDoubleClick={() => {
              if (item.type === "photo") store.getState().setCropId(item.id);
            }}
          >
            {selected && !cropping && (
              <>
                <div
                  className={`${HANDLE} top-0 left-1/2 -translate-x-1/2 -translate-y-[180%] cursor-grab`}
                  onPointerDown={(e) => start(e, item, "rotate")}
                  aria-hidden
                />
                <div
                  className={`${HANDLE} right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize`}
                  onPointerDown={(e) => start(e, item, "resize")}
                  aria-hidden
                />
              </>
            )}
          </div>
        );
      })}

      {guides.v.map((g) => (
        <div
          key={`v${g}`}
          className="pointer-events-none absolute inset-y-0 w-px bg-pink-500"
          style={{ left: `${g * 100}%`, zIndex: 10_000 }}
        />
      ))}
      {guides.h.map((g) => (
        <div
          key={`h${g}`}
          className="pointer-events-none absolute inset-x-0 h-px bg-pink-500"
          style={{ top: `${g * 100}%`, zIndex: 10_000 }}
        />
      ))}
    </div>
  );
}
