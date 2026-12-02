import { produce, type Draft } from "immer";
import { createStore } from "zustand/vanilla";
import type { Doc } from "@/lib/editor/operations";

export const HISTORY_LIMIT = 100;

type Recipe = (draft: Draft<Doc>) => void;

export interface EditorState {
  doc: Doc;
  past: Doc[];
  future: Doc[];
  /** Doc at the start of a drag, so the whole drag becomes one undo step. */
  gestureStart: Doc | null;

  selectedId: string | null;
  pageIndex: number;
  snap: boolean;
  lockAspect: boolean;

  /** Apply an edit as one undo step. */
  commit(recipe: Recipe): void;
  /** Apply an edit during a drag without recording history. */
  live(recipe: Recipe): void;
  beginGesture(): void;
  endGesture(): void;
  undo(): void;
  redo(): void;

  select(id: string | null): void;
  setPageIndex(index: number): void;
  toggleSnap(): void;
  toggleLockAspect(): void;
}

const pushPast = (past: Doc[], doc: Doc) =>
  [...past, doc].slice(-HISTORY_LIMIT);

export function createEditorStore(doc: Doc) {
  return createStore<EditorState>()((set) => ({
    doc,
    past: [],
    future: [],
    gestureStart: null,
    selectedId: null,
    pageIndex: 0,
    snap: true,
    lockAspect: true,

    commit: (recipe) =>
      set((s) => {
        const next = produce(s.doc, recipe);
        if (next === s.doc) return s;
        return { doc: next, past: pushPast(s.past, s.doc), future: [] };
      }),

    live: (recipe) => set((s) => ({ doc: produce(s.doc, recipe) })),

    beginGesture: () => set((s) => ({ gestureStart: s.doc })),

    endGesture: () =>
      set((s) => {
        const start = s.gestureStart;
        if (!start || start === s.doc) return { gestureStart: null };
        return {
          gestureStart: null,
          past: pushPast(s.past, start),
          future: [],
        };
      }),

    undo: () =>
      set((s) => {
        const prev = s.past.at(-1);
        if (!prev) return s;
        return {
          doc: prev,
          past: s.past.slice(0, -1),
          future: [s.doc, ...s.future],
        };
      }),

    redo: () =>
      set((s) => {
        const [next, ...rest] = s.future;
        if (!next) return s;
        return { doc: next, past: pushPast(s.past, s.doc), future: rest };
      }),

    select: (id) => set({ selectedId: id }),
    setPageIndex: (index) => set({ pageIndex: index }),
    toggleSnap: () => set((s) => ({ snap: !s.snap })),
    toggleLockAspect: () => set((s) => ({ lockAspect: !s.lockAspect })),
  }));
}

export type EditorStore = ReturnType<typeof createEditorStore>;
