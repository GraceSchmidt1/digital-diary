"use client";

import { useMemo } from "react";
import {
  addPage,
  deletePage,
  duplicatePage,
  movePage,
  pageItems,
} from "@/lib/editor/operations";
import {
  TEMPLATE_IDS,
  TEMPLATES,
  type TemplateId,
} from "@/lib/editor/templates";
import { PageRenderer } from "@/components/diary/PageRenderer";
import { useEditor, useEditorContext } from "./EditorContext";
import { ToolButton } from "./Toolbar";

/** Page thumbnails for navigation, plus actions for the current page. */
export function ThumbnailStrip({ index }: { index: number }) {
  const { store } = useEditorContext();
  const images = useEditor((s) => s.images);
  const diary = useEditor((s) => s.doc.diary);
  const pages = useEditor((s) => s.doc.pages);
  const items = useEditor((s) => s.doc.items);
  const byPage = useMemo(
    () => new Map(pages.map((p) => [p.id, pageItems({ items }, p.id)])),
    [pages, items],
  );
  const current = pages[index];
  const s = () => store.getState();

  const go = (i: number) => {
    s().select(null);
    s().setPageIndex(i);
  };

  return (
    <section className="flex flex-col gap-2" aria-label="Pages">
      <ol className="flex gap-2 overflow-x-auto p-1">
        {pages.map((page, i) => (
          <li key={page.id} className="w-12 shrink-0 sm:w-14">
            <button
              type="button"
              onClick={() => go(i)}
              aria-label={`Page ${i + 1}`}
              aria-current={i === index ? "page" : undefined}
              className="block w-full rounded-sm outline-offset-2 aria-[current=page]:outline-2 aria-[current=page]:outline-sky-500"
            >
              <div className="pointer-events-none">
                <PageRenderer
                  page={page}
                  items={byPage.get(page.id) ?? []}
                  theme={diary.theme}
                  pageSize={diary.pageSize}
                  images={images}
                />
              </div>
            </button>
          </li>
        ))}
      </ol>

      {current && (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Add page"
            className="min-h-9 rounded-md border bg-white px-2 text-sm"
            value=""
            onChange={(e) => {
              const template = e.target.value as TemplateId;
              s().commit((d) => addPage(d, index + 1, template));
              go(index + 1);
            }}
          >
            <option value="" disabled>
              + Add page…
            </option>
            {TEMPLATE_IDS.map((id) => (
              <option key={id} value={id}>
                {TEMPLATES[id].name}
              </option>
            ))}
          </select>
          <ToolButton
            label="Move page earlier"
            disabled={index === 0}
            onClick={() => {
              s().commit((d) => movePage(d, current.id, -1));
              go(index - 1);
            }}
          >
            ←
          </ToolButton>
          <ToolButton
            label="Move page later"
            disabled={index === pages.length - 1}
            onClick={() => {
              s().commit((d) => movePage(d, current.id, 1));
              go(index + 1);
            }}
          >
            →
          </ToolButton>
          <ToolButton
            onClick={() => {
              s().commit((d) => duplicatePage(d, current.id));
              go(index + 1);
            }}
          >
            Duplicate page
          </ToolButton>
          <ToolButton
            disabled={pages.length <= 1}
            onClick={() => {
              if (!window.confirm(`Delete page ${index + 1}?`)) return;
              s().commit((d) => deletePage(d, current.id));
              go(Math.max(0, index - 1));
            }}
          >
            Delete page
          </ToolButton>
        </div>
      )}
    </section>
  );
}
