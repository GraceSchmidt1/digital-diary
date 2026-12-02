"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { SaveStatus } from "@/lib/editor/autosave";
import { deleteItem, duplicateItem, shiftLayer } from "@/lib/editor/operations";
import {
  matchPreset,
  PRESET_IDS,
  PRESETS,
  type PresetId,
} from "@/lib/theme/presets";
import { useEditor, useEditorContext } from "./EditorContext";
import { AddTools, LabelTools, StickerTools, TapeTools } from "./ItemTools";
import { PhotoTools } from "./PhotoTools";

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "Saved",
  saving: "Saving…",
  error: "Couldn't save",
};

export function ToolButton({
  children,
  pressed,
  ...props
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-label={props.label}
      aria-pressed={pressed}
      onClick={props.onClick}
      disabled={props.disabled}
      className="min-h-9 rounded-md border bg-white px-2.5 text-sm hover:bg-stone-100 disabled:opacity-40 aria-pressed:border-sky-500 aria-pressed:bg-sky-50"
    >
      {children}
    </button>
  );
}

export function Toolbar({
  status,
  pageIndex,
}: {
  status: SaveStatus;
  pageIndex: number;
}) {
  const { store } = useEditorContext();
  const diary = useEditor((s) => s.doc.diary);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const snap = useEditor((s) => s.snap);
  const lockAspect = useEditor((s) => s.lockAspect);
  const selected = useEditor((s) =>
    s.selectedId ? s.doc.items[s.selectedId] : undefined,
  );
  const selectedId = selected?.id ?? null;
  const preset = matchPreset(diary.theme);
  const s = () => store.getState();

  return (
    <div className="flex flex-col gap-2">
      <header className="flex flex-wrap items-center gap-2">
        <Link href="/library" className="text-sm underline">
          ← Library
        </Link>
        <h1 className="mr-auto font-(family-name:--font-fraunces) text-xl">
          {diary.title}
        </h1>
        <span className="text-xs text-stone-500" role="status">
          {STATUS_TEXT[status]}
        </span>
        <ToolButton label="Undo" onClick={() => s().undo()} disabled={!canUndo}>
          ↶
        </ToolButton>
        <ToolButton label="Redo" onClick={() => s().redo()} disabled={!canRedo}>
          ↷
        </ToolButton>
        <ToolButton pressed={snap} onClick={() => s().toggleSnap()}>
          Snap
        </ToolButton>
        <select
          aria-label="Theme"
          className="min-h-9 rounded-md border bg-white px-2 text-sm"
          value={preset ?? "custom"}
          onChange={(e) => {
            const theme = structuredClone(
              PRESETS[e.target.value as PresetId].theme,
            );
            s().commit((d) => {
              d.diary.theme = theme;
            });
          }}
        >
          {PRESET_IDS.map((id) => (
            <option key={id} value={id}>
              {PRESETS[id].name}
            </option>
          ))}
          {!preset && (
            <option value="custom" disabled>
              Custom
            </option>
          )}
        </select>
      </header>

      <div
        className="flex flex-wrap items-center gap-2"
        role="toolbar"
        aria-label="Add"
      >
        <AddTools pageIndex={pageIndex} />
      </div>

      {/* Context toolbar for the selected item. Always rendered to avoid layout shift. */}
      <div
        className="flex min-h-9 flex-wrap items-center gap-2"
        aria-label="Selected item"
        role="toolbar"
      >
        <ToolButton
          disabled={!selectedId}
          onClick={() =>
            selectedId && s().commit((d) => shiftLayer(d, selectedId, 1))
          }
        >
          Forward
        </ToolButton>
        <ToolButton
          disabled={!selectedId}
          onClick={() =>
            selectedId && s().commit((d) => shiftLayer(d, selectedId, -1))
          }
        >
          Back
        </ToolButton>
        <ToolButton
          disabled={!selectedId}
          onClick={() => {
            if (!selectedId) return;
            let copyId: string | undefined;
            s().commit((d) => {
              copyId = duplicateItem(d, selectedId);
            });
            if (copyId) s().select(copyId);
          }}
        >
          Duplicate
        </ToolButton>
        <ToolButton
          disabled={!selectedId}
          onClick={() => {
            if (!selectedId) return;
            s().commit((d) => deleteItem(d, selectedId));
            s().select(null);
          }}
        >
          Delete
        </ToolButton>
        {(selected?.type === "photo" || selected?.type === "sticker") && (
          <ToolButton
            pressed={lockAspect}
            onClick={() => s().toggleLockAspect()}
          >
            Lock ratio
          </ToolButton>
        )}
        {selected?.type === "photo" && <PhotoTools item={selected} />}
        {selected?.type === "label" && <LabelTools item={selected} />}
        {selected?.type === "sticker" && <StickerTools item={selected} />}
        {selected?.type === "tape" && <TapeTools item={selected} />}
      </div>
    </div>
  );
}
