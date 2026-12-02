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
import { LabelEditor } from "./LabelEditor";

type Mode = "move" | "resize" | "rotate" | "pan";

interface Gesture {
  mode: Mode;
  item: PageItem;
  startX: number;
  startY: number;
  box: Box;
  rect: DOMRect;
  /** Photo crop at the start, for panning. */
  crop?: PhotoProps["crop"];
  /** Whether the item was already selected when the gesture began. */
  wasSelected: boolean;
  moved: boolean;
  longPress?: ReturnType<typeof setTimeout>;
}

const LONG_PRESS_MS = 500;
const DOUBLE_TAP_MS = 350;
const MOVE_TOLERANCE_PX = 6;
/** Text and tape stretch freely; photos and stickers keep their shape. */
const FREE_RESIZE = new Set<PageItem["type"]>(["label", "tape"]);

const HANDLE =
  "absolute size-5 rounded-full border-2 border-sky-500 bg-white shadow touch-none pointer-coarse:size-8";

/**
 * Transparent hit boxes over each item, plus handles for the selected one.
 * Uses Pointer Events, so mouse, pen and touch all work the same way.
 *
 * Taps: double-tap a photo to lift and flip it; tap a selected label to edit it;
 * tap an empty slot or sample photo to fill it; long-press a photo to crop it.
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
  const editingId = useEditor((s) => s.editingId);
  const layerRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  /** Whether the last pointer gesture was a drag or long-press (so its click isn't a tap). */
  const lastDragged = useRef(false);
  const lastTap = useRef<{ id: string; at: number } | null>(null);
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
    const wasSelected = store.getState().selectedId === item.id;
    selectItem(item);
    e.currentTarget.setPointerCapture(e.pointerId);
    const cropping = item.id === store.getState().cropId;
    const g: Gesture = {
      mode: cropping && mode === "move" ? "pan" : mode,
      item,
      startX: e.clientX,
      startY: e.clientY,
      box: pickBox(item),
      rect,
      crop: item.type === "photo" ? item.props.crop : undefined,
      wasSelected,
      moved: false,
    };
    if (
      g.mode === "move" &&
      item.type === "photo" &&
      e.pointerType !== "mouse"
    ) {
      g.longPress = setTimeout(() => {
        if (gesture.current !== g || g.moved) return;
        end(false);
        lastDragged.current = true;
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

  function onTap(g: Gesture) {
    const { item } = g;
    const s = store.getState();
    if (item.type === "label" && g.wasSelected) {
      s.setEditingId(item.id);
      return;
    }
    if (item.type !== "photo" || fillTarget(item)) return;
    const now = performance.now();
    const prev = lastTap.current;
    if (prev?.id === item.id && now - prev.at < DOUBLE_TAP_MS) {
      lastTap.current = null;
      s.setFocusId(item.id);
    } else {
      lastTap.current = { id: item.id, at: now };
    }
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
    if (!g.moved) return;

    if (g.mode === "pan") {
      const image =
        g.item.type === "photo"
          ? store.getState().images[g.item.props.imageId]
          : undefined;
      if (!g.crop || !image) return;
      // The frame's padding is ignored, so panning is slightly faster than the finger. Fine for now.
      const frame = {
        width: g.box.w * page.width,
        height: g.box.h * page.height,
      };
      const crop = panCrop(g.crop, dx, dy, frame, image.width / image.height);
      store.getState().live((d) => setPhotoProps(d, g.item.id, { crop }));
      return;
    }

    let box: Box;
    let nextGuides = NO_GUIDES;
    if (g.mode === "move") {
      box = moveBox(g.box, dx, dy, page);
      if (snap) ({ box, guides: nextGuides } = snapBox(box));
    } else if (g.mode === "resize") {
      // Shift flips the aspect-ratio lock for this drag.
      const lock = !FREE_RESIZE.has(g.item.type) && lockAspect !== e.shiftKey;
      box = resizeBox(g.box, dx, dy, page, lock);
    } else {
      const pointer = { x: e.clientX - g.rect.left, y: e.clientY - g.rect.top };
      box = rotateBox(g.box, pointer, page, e.shiftKey);
    }

    setGuides(nextGuides);
    store.getState().live((d) => setItemBox(d, g.item.id, box));
  }

  function end(tap = true) {
    const g = gesture.current;
    if (!g) return;
    clearTimeout(g.longPress);
    lastDragged.current = g.moved;
    gesture.current = null;
    setGuides(NO_GUIDES);
    store.getState().endGesture();
    if (tap && !g.moved && g.mode === "move") onTap(g);
  }

  return (
    <div
      ref={layerRef}
      className="absolute inset-0"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) store.getState().select(null);
      }}
      onPointerMove={move}
      onPointerUp={() => end()}
      onPointerCancel={() => end(false)}
    >
      {items.map((item) => {
        const selected = item.id === selectedId;
        const cropping = item.id === cropId;
        const editing = item.id === editingId && item.type === "label";
        return (
          <div
            key={item.id}
            data-item-id={item.id}
            role="button"
            tabIndex={0}
            aria-label={
              item.type === "slot"
                ? "Empty photo slot, press to add a photo"
                : fillTarget(item)
                  ? "Sample photo, press to replace it with yours"
                  : item.type === "photo"
                    ? "Photo, press F to flip"
                    : item.type === "label"
                      ? `Text: ${item.props.text || "empty"}, press Enter to edit`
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
          >
            {editing && <LabelEditor item={item} />}
            {selected && !cropping && !editing && (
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
