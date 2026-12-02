import { useEffect, useState } from "react";
import { Autosaver, type SaveStatus } from "@/lib/editor/autosave";
import { getRepository } from "@/lib/repository";
import type { EditorStore } from "@/lib/store/editorStore";

/** Saves the editor doc 800ms after the last change, and right away when the tab is hidden or closed. */
export function useAutosave(store: EditorStore): SaveStatus {
  const [status, setStatus] = useState<SaveStatus>("saved");

  useEffect(() => {
    const saver = new Autosaver(
      getRepository(),
      () => store.getState().doc,
      store.getState().doc,
      setStatus,
    );
    const unsubscribe = store.subscribe((s, prev) => {
      if (s.doc !== prev.doc) saver.schedule();
    });
    const flush = () => void saver.flush();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);

    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      saver.dispose();
      void saver.flush();
    };
  }, [store]);

  return status;
}
