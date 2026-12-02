"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { PageItem } from "@/lib/schema";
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
import { setItemBox } from "@/lib/editor/operations";
import { useEditor, useEditorContext } from "./EditorContext";

type Mode = "move" | "resize" | "rotate";

interface Gesture {
  mode: Mode;
  id: string;
  startX: number;
  startY: number;
  box: Box;
  rect: DOMRect;
}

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
  const layerRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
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
    gesture.current = {
      mode,
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      box: pickBox(item),
      rect,
    };
    store.getState().beginGesture();
  }

  function move(e: PointerEvent) {
    const g = gesture.current;
    if (!g) return;
    const { snap, lockAspect } = store.getState();
    const page = { width: g.rect.width, height: g.rect.height };
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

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
        return (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            aria-label={`${item.type} item`}
            aria-pressed={selected}
            className={`absolute cursor-move touch-none outline-offset-2 focus-visible:outline-2 focus-visible:outline-sky-500 ${
              selected ? "outline-2 outline-sky-500" : ""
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
          >
            {selected && (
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
