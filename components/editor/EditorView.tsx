"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Spread } from "@/components/diary/Spread";
import { Reader } from "@/components/reader/Reader";
import { useAutosave } from "@/lib/hooks/useAutosave";
import { EditablePage } from "./EditablePage";
import { PhotoFocus } from "./PhotoFocus";
import { ThemePanel } from "./ThemePanel";
import { useEditor, useEditorContext } from "./EditorContext";
import { ThumbnailStrip } from "./ThumbnailStrip";
import { ToolButton, Toolbar } from "./Toolbar";
import { useEditorKeyboard } from "./useEditorKeyboard";

export function EditorView() {
  const { store } = useEditorContext();
  const pages = useEditor((s) => s.doc.pages);
  const pageSize = useEditor((s) => s.doc.diary.pageSize);
  const pageIndex = useEditor((s) => s.pageIndex);
  const focused = useEditor((s) => s.focusId !== null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const status = useAutosave(store);
  useEditorKeyboard(store);

  // Undo or delete can leave the index past the end.
  const index = Math.min(pageIndex, pages.length - 1);

  if (reading) return <ReadMode onEdit={() => setReading(false)} />;

  return (
    <>
      <main
        // On desktop, leave room for the settings panel so the notebook stays in view.
        className={`flex flex-1 flex-col gap-3 p-3 sm:p-4 ${settingsOpen ? "md:pr-[376px]" : ""}`}
        // While a photo is lifted, the notebook behind it can't be reached.
        inert={focused}
      >
        <Toolbar
          status={status}
          pageIndex={index}
          settingsOpen={settingsOpen}
          onToggleSettings={() => setSettingsOpen((o) => !o)}
          onRead={() => {
            store.getState().select(null);
            setSettingsOpen(false);
            setReading(true);
          }}
        />
        <Spread
          pages={pages}
          pageSize={pageSize}
          index={index}
          onIndexChange={(i) => {
            store.getState().select(null);
            store.getState().setPageIndex(i);
          }}
          renderPage={(page) => <EditablePage page={page} />}
          reservedHeight="22rem"
        />
        <ThumbnailStrip index={index} />
      </main>
      {settingsOpen && <ThemePanel onClose={closeSettings} />}
      <PhotoFocus />
    </>
  );
}

/** The editor's diary in the page-turn reader. Autosave keeps running underneath. */
function ReadMode({ onEdit }: { onEdit: () => void }) {
  const doc = useEditor((s) => s.doc);
  const images = useEditor((s) => s.images);
  const items = useMemo(() => Object.values(doc.items), [doc.items]);
  return (
    <Reader
      diary={doc.diary}
      pages={doc.pages}
      items={items}
      images={images}
      header={
        <header className="flex items-center gap-2">
          <Link href="/library" className="text-sm underline">
            ← Library
          </Link>
          <h1 className="mr-auto font-(family-name:--font-fraunces) text-xl">
            {doc.diary.title}
          </h1>
          <ToolButton onClick={onEdit}>Edit</ToolButton>
        </header>
      }
    />
  );
}
