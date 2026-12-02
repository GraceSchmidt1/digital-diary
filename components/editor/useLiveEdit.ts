import type { EditorState } from "@/lib/store/editorStore";
import { useEditorContext } from "./EditorContext";

/**
 * Sliders, colour pickers and text fields fire many changes per interaction:
 * record them as one undo step, from focus (`begin`) to blur (`end`).
 */
export function useLiveEdit() {
  const { store } = useEditorContext();
  const s = () => store.getState();
  return {
    begin: () => s().beginGesture(),
    end: () => s().endGesture(),
    apply: (recipe: Parameters<EditorState["commit"]>[0]) =>
      (s().gestureStart ? s().live : s().commit)(recipe),
  };
}
