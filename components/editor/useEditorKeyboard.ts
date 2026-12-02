import { useEffect } from "react";
import { moveBox, pickBox } from "@/lib/editor/geometry";
import { deleteItem, duplicateItem, setItemBox } from "@/lib/editor/operations";
import type { EditorStore } from "@/lib/store/editorStore";

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Editor shortcuts: undo/redo, nudge, delete, duplicate, flip (F), edit text (Enter), deselect. */
export function useEditorKeyboard(store: EditorStore) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        e.target.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }
      const s = store.getState();
      // The flip view and inline text editing handle their own keys.
      if (s.focusId || s.editingId) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && (key === "z" || key === "y")) {
        e.preventDefault();
        if (key === "y" || e.shiftKey) s.redo();
        else s.undo();
        return;
      }

      const id = s.selectedId;
      const item = id ? s.doc.items[id] : undefined;
      if (!id || !item) return;

      const onItemOrPage =
        !(e.target instanceof HTMLElement) ||
        e.target === document.body ||
        e.target.hasAttribute("data-item-id");

      if (key === "f" && !mod && item.type === "photo") {
        e.preventDefault();
        s.setFocusId(id);
      } else if (e.key === "Enter" && onItemOrPage && item.type === "label") {
        e.preventDefault();
        s.setEditingId(id);
      } else if (e.key === "Escape") {
        if (s.cropId) s.setCropId(null);
        else s.select(null);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        s.commit((d) => deleteItem(d, id));
        s.select(null);
      } else if (mod && key === "d") {
        e.preventDefault();
        let copyId: string | undefined;
        s.commit((d) => {
          copyId = duplicateItem(d, id);
        });
        if (copyId) s.select(copyId);
      } else if (e.key in ARROWS) {
        const page = document
          .querySelector(`[data-editable-page="${item.pageId}"]`)
          ?.getBoundingClientRect();
        if (!page) return;
        e.preventDefault();
        const [ux, uy] = ARROWS[e.key]!;
        const step = e.shiftKey ? 10 : 1;
        const box = moveBox(pickBox(item), ux * step, uy * step, page);
        s.commit((d) => setItemBox(d, id, box));
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [store]);
}
