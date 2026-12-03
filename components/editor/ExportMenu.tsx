"use client";

import { useState } from "react";
import { useEditorContext } from "./EditorContext";
import { Popover } from "./Popover";

/** Export the current page as PNG or the whole diary as PDF. */
export function ExportMenu({ pageIndex }: { pageIndex: number }) {
  const { store } = useEditorContext();
  const [busy, setBusy] = useState<"png" | "pdf" | null>(null);
  const [failed, setFailed] = useState(false);

  async function run(kind: "png" | "pdf", close: () => void) {
    setBusy(kind);
    setFailed(false);
    try {
      const { exportPagePng, exportDiaryPdf } =
        await import("@/lib/export/exportDiary");
      const { doc, images } = store.getState();
      if (kind === "png") await exportPagePng(doc, pageIndex, images);
      else await exportDiaryPdf(doc, images);
      close();
    } catch (error) {
      console.error(error);
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  const item =
    "rounded-md px-3 py-1.5 text-left hover:bg-stone-100 disabled:opacity-50";
  return (
    <Popover
      label="Export"
      panelLabel="Export"
      align="right"
      panelClassName="flex w-56 flex-col gap-1 text-sm"
    >
      {(close) => (
        <>
          <button
            type="button"
            role="menuitem"
            className={item}
            disabled={busy !== null}
            onClick={() => run("png", close)}
          >
            {busy === "png" ? "Exporting…" : `This page as PNG`}
          </button>
          <button
            type="button"
            role="menuitem"
            className={item}
            disabled={busy !== null}
            onClick={() => run("pdf", close)}
          >
            {busy === "pdf" ? "Exporting…" : "Whole diary as PDF"}
          </button>
          {failed && (
            <p role="alert" className="px-3 text-red-700">
              Export failed. Please try again.
            </p>
          )}
        </>
      )}
    </Popover>
  );
}
