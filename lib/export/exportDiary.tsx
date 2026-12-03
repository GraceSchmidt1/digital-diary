"use client";

import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { PageRenderer } from "@/components/diary/PageRenderer";
import type { Doc } from "@/lib/editor/operations";
import type { ImageMap } from "@/lib/images/types";
import type { Page } from "@/lib/schema";

/** Pages are rendered at this width for export, so output is the same on any screen. */
const EXPORT_WIDTH = 1600;

/**
 * Draws pages off-screen with the same PageRenderer as the app, then rasterises each one.
 * The export libraries are loaded only when an export starts.
 */
async function renderPages(
  doc: Doc,
  pages: Page[],
  images: ImageMap,
  encode: (node: HTMLElement) => Promise<string>,
): Promise<string[]> {
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-100000px;top:0;width:${EXPORT_WIDTH}px;pointer-events:none`;
  host.setAttribute("aria-hidden", "true");
  document.body.append(host);
  const root = createRoot(host);
  const items = Object.values(doc.items);
  const out: string[] = [];
  try {
    for (const page of pages) {
      flushSync(() =>
        root.render(
          <PageRenderer
            page={page}
            items={items.filter((i) => i.pageId === page.id)}
            theme={doc.diary.theme}
            pageSize={doc.diary.pageSize}
            images={images}
            flat
          />,
        ),
      );
      const node = host.firstElementChild as HTMLElement;
      await Promise.all(
        [...node.querySelectorAll("img")].map((img) =>
          img.decode().catch(() => {}),
        ),
      );
      await document.fonts.ready;
      out.push(await encode(node));
    }
  } finally {
    root.unmount();
    host.remove();
  }
  return out;
}

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "diary";

/** Saves one page as a PNG. */
export async function exportPagePng(
  doc: Doc,
  pageIndex: number,
  images: ImageMap,
) {
  const { toPng } = await import("html-to-image");
  const page = doc.pages[pageIndex];
  if (!page) return;
  const [png] = await renderPages(doc, [page], images, (node) =>
    toPng(node, { pixelRatio: 1 }),
  );
  download(png!, `${slug(doc.diary.title)}-page-${pageIndex + 1}.png`);
}

/** Saves the whole diary as a PDF, one page per diary page. */
export async function exportDiaryPdf(doc: Doc, images: ImageMap) {
  const [{ toJpeg }, { buildPdf }] = await Promise.all([
    import("html-to-image"),
    import("./pdf"),
  ]);
  const jpegs = await renderPages(doc, doc.pages, images, (node) =>
    toJpeg(node, { pixelRatio: 1, quality: 0.92 }),
  );
  buildPdf(jpegs, doc.diary.pageSize).save(`${slug(doc.diary.title)}.pdf`);
}
