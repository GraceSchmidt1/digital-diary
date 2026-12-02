"use client";

import { MAX_ZOOM, MIN_ZOOM, zoomCrop } from "@/lib/editor/crop";
import { setPhotoProps } from "@/lib/editor/operations";
import { pickPhotoFiles } from "@/lib/editor/pickFiles";
import { uploadPhotos } from "@/lib/editor/upload";
import type { PageItem } from "@/lib/schema";
import { useEditor, useEditorContext } from "./EditorContext";
import { FramePicker } from "./FramePicker";
import { ToolButton } from "./Toolbar";

/** "Add photos" file picker. Fills the selected slot, else the current page. */
export function AddPhotosButton({ pageIndex }: { pageIndex: number }) {
  const { store } = useEditorContext();
  const upload = useEditor((s) => s.upload);
  const error = useEditor((s) => s.uploadError);

  function onFiles(files: File[]) {
    const s = store.getState();
    const selected = s.selectedId ? s.doc.items[s.selectedId] : undefined;
    if (selected?.type === "slot") {
      void uploadPhotos(store, files, selected.pageId, { slotId: selected.id });
      return;
    }
    const page = s.doc.pages[pageIndex];
    if (page) void uploadPhotos(store, files, page.id);
  }

  return (
    <>
      <ToolButton
        onClick={() => pickPhotoFiles(onFiles)}
        disabled={upload !== null}
      >
        {upload
          ? `Adding ${Math.min(upload.done + 1, upload.total)} of ${upload.total}…`
          : "+ Add photos"}
      </ToolButton>
      {error && (
        <span role="alert" className="text-xs text-red-700">
          {error}
        </span>
      )}
    </>
  );
}

type Photo = Extract<PageItem, { type: "photo" }>;

/** Frame picker and crop controls for a selected photo. */
export function PhotoTools({ item }: { item: Photo }) {
  const { store } = useEditorContext();
  const cropping = useEditor((s) => s.cropId === item.id);
  const s = () => store.getState();

  if (!cropping) {
    return (
      <>
        <ToolButton onClick={() => s().setFocusId(item.id)}>Flip</ToolButton>
        <FramePicker item={item} />
        <ToolButton onClick={() => s().setCropId(item.id)}>Crop</ToolButton>
      </>
    );
  }

  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        Zoom
        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={item.props.crop.scale}
          onPointerDown={() => s().beginGesture()}
          onPointerUp={() => s().endGesture()}
          onChange={(e) => {
            const crop = zoomCrop(item.props.crop, Number(e.target.value));
            const apply = s().gestureStart ? s().live : s().commit;
            apply((d) => setPhotoProps(d, item.id, { crop }));
          }}
        />
      </label>
      <span className="text-xs text-stone-500">Drag the photo to move it</span>
      <ToolButton onClick={() => s().setCropId(null)}>Done</ToolButton>
    </>
  );
}
