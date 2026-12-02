"use client";

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import type { EditorState, EditorStore } from "@/lib/store/editorStore";

interface EditorContextValue {
  store: EditorStore;
  /** imageId → object URL */
  imageUrls: Record<string, string>;
}

const EditorContext = createContext<EditorContextValue | null>(null);

export const EditorProvider = EditorContext.Provider;

export function useEditorContext(): EditorContextValue {
  const value = useContext(EditorContext);
  if (!value)
    throw new Error("useEditorContext must be used inside <EditorProvider>");
  return value;
}

/** Subscribe to part of the editor state. Selectors must return stable values (no new arrays). */
export function useEditor<T>(selector: (state: EditorState) => T): T {
  return useStore(useEditorContext().store, selector);
}
