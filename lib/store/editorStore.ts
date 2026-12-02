import { produce, type Draft } from "immer";
import { createStore } from "zustand/vanilla";
import type { Doc } from "@/lib/editor/operations";
import type { ImageInfo, ImageMap } from "@/lib/images/types";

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
  /** Photo being cropped (pan/zoom inside its frame), if any. */
  cropId: string | null;
  /** Photo lifted into the flip view, if any. */
  focusId: string | null;
  /** Label being edited inline, if any. */
  editingId: string | null;
  /** Loaded images. Not part of undo history; images are stored as soon as they're added. */
  images: ImageMap;
  upload: { done: number; total: number } | null;
  uploadError: string | null;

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
  setCropId(id: string | null): void;
  setFocusId(id: string | null): void;
  setEditingId(id: string | null): void;
  addImage(id: string, info: ImageInfo): void;
  setUpload(upload: EditorState["upload"], error?: string | null): void;
}

const pushPast = (past: Doc[], doc: Doc) =>
  [...past, doc].slice(-HISTORY_LIMIT);

export function createEditorStore(doc: Doc, images: ImageMap = {}) {
  return createStore<EditorState>()((set) => ({
    doc,
    past: [],
    future: [],
    gestureStart: null,
    selectedId: null,
    pageIndex: 0,
    snap: true,
    lockAspect: true,
    cropId: null,
    focusId: null,
    editingId: null,
    images,
    upload: null,
    uploadError: null,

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

    // Selecting something else ends crop mode.
    select: (id) =>
      set((s) => ({
        selectedId: id,
        cropId: id !== null && id === s.cropId ? s.cropId : null,
        editingId: id !== null && id === s.editingId ? s.editingId : null,
      })),
    setPageIndex: (index) => set({ pageIndex: index }),
    toggleSnap: () => set((s) => ({ snap: !s.snap })),
    toggleLockAspect: () => set((s) => ({ lockAspect: !s.lockAspect })),
    setCropId: (id) =>
      set((s) => ({ cropId: id, selectedId: id ?? s.selectedId })),
    setFocusId: (id) =>
      set((s) => ({
        focusId: id,
        cropId: null,
        selectedId: id ?? s.selectedId,
      })),
    setEditingId: (id) =>
      set((s) => ({
        editingId: id,
        cropId: null,
        selectedId: id ?? s.selectedId,
      })),
    addImage: (id, info) =>
      set((s) => ({ images: { ...s.images, [id]: info } })),
    setUpload: (upload, error) =>
      set((s) => ({
        upload,
        uploadError: error === undefined ? s.uploadError : error,
      })),
  }));
}

export type EditorStore = ReturnType<typeof createEditorStore>;
