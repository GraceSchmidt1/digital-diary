"use client";

import { useRef, useState } from "react";
import type { PageItem } from "@/lib/schema";
import { deleteItem, setItemProps } from "@/lib/editor/operations";
import { labelClass, labelStyle } from "@/components/items/items";
import { useEditorContext } from "./EditorContext";

type Label = Extract<PageItem, { type: "label" }>;

/**
 * Inline text editing: a textarea laid exactly over the label (it sits inside
 * the label's rotated hit box and shares its styles). Saves as one undo step
 * when you finish; an empty label is removed.
 */
export function LabelEditor({ item }: { item: Label }) {
  const { store } = useEditorContext();
  const [text, setText] = useState(item.props.text);
  const finished = useRef(false);

  function finish() {
    if (finished.current) return;
    finished.current = true;
    const s = store.getState();
    const next = text.replace(/\s+$/, "");
    if (!next.trim()) {
      s.commit((d) => deleteItem(d, item.id));
      s.select(null);
    } else if (next !== item.props.text) {
      s.commit((d) => setItemProps(d, item.id, "label", { text: next }));
    }
    s.setEditingId(null);
  }

  return (
    <textarea
      autoFocus
      aria-label="Label text"
      placeholder="Type here…"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={finish}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          e.preventDefault();
          finish();
        }
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={`${labelClass(item.props)} block touch-auto resize-none outline-none ${
        item.props.background === "none" ? "bg-transparent" : ""
      }`}
      style={labelStyle(item.props)}
    />
  );
}
