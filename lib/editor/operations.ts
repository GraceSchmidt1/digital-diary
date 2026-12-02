import { current, type Draft } from "immer";
import { newId, nowIso } from "@/lib/ids";
import type { Diary, Page, PageItem } from "@/lib/schema";
import { clampBox, pickBox, type Box } from "./geometry";
import { templateItems, type TemplateId } from "./templates";

/** Everything the editor edits. Undo/redo snapshots this whole object (immer shares unchanged parts). */
export interface Doc {
  diary: Diary;
  /** Sorted by position; positions always equal the array index. */
  pages: Page[];
  items: Record<string, PageItem>;
}

type D = Draft<Doc>;

const DUPLICATE_OFFSET = 0.03;

export function pageItems(d: D | Pick<Doc, "items">, pageId: string) {
  return Object.values(d.items)
    .filter((i) => i.pageId === pageId)
    .sort((a, b) => a.z - b.z);
}

function renumberPages(d: D) {
  d.pages.forEach((p, i) => {
    p.position = i;
  });
}

// Items

export function setItemBox(d: D, id: string, box: Box) {
  const item = d.items[id];
  if (item) Object.assign(item, box);
}

export function deleteItem(d: D, id: string) {
  delete d.items[id];
}

/** Returns the new item's id. */
export function duplicateItem(d: D, id: string): string | undefined {
  const src = d.items[id];
  if (!src) return undefined;
  const t = nowIso();
  const top = pageItems(d, src.pageId).at(-1)?.z ?? 0;
  const copy: PageItem = {
    ...current(src),
    ...clampBox({
      ...pickBox(src),
      x: src.x + DUPLICATE_OFFSET,
      y: src.y + DUPLICATE_OFFSET,
    }),
    id: newId(),
    z: top + 1,
    createdAt: t,
    updatedAt: t,
  };
  d.items[copy.id] = copy;
  return copy.id;
}

/** Move one step up (+1) or down (-1) in the page's stacking order. */
export function shiftLayer(d: D, id: string, dir: 1 | -1) {
  const item = d.items[id];
  if (!item) return;
  const stack = pageItems(d, item.pageId);
  const i = stack.findIndex((s) => s.id === id);
  const j = i + dir;
  if (j < 0 || j >= stack.length) return;
  [stack[i], stack[j]] = [stack[j]!, stack[i]!];
  stack.forEach((s, k) => {
    s.z = k + 1;
  });
}

// Pages

/** Insert a page at `index`, filled from a template. */
export function addPage(d: D, index: number, template: TemplateId) {
  const t = nowIso();
  const page: Page = {
    id: newId(),
    diaryId: d.diary.id,
    position: index,
    background: null,
    createdAt: t,
    updatedAt: t,
  };
  d.pages.splice(index, 0, page);
  renumberPages(d);
  for (const item of templateItems(template, page.id)) d.items[item.id] = item;
}

/** Deletes a page and its items. The last remaining page can't be deleted. */
export function deletePage(d: D, pageId: string) {
  if (d.pages.length <= 1) return;
  d.pages = d.pages.filter((p) => p.id !== pageId);
  for (const item of pageItems(d, pageId)) delete d.items[item.id];
  renumberPages(d);
}

/** Copies a page and its items, inserting the copy right after it. */
export function duplicatePage(d: D, pageId: string) {
  const index = d.pages.findIndex((p) => p.id === pageId);
  const src = d.pages[index];
  if (!src) return;
  const t = nowIso();
  const page: Page = {
    ...current(src),
    id: newId(),
    createdAt: t,
    updatedAt: t,
  };
  d.pages.splice(index + 1, 0, page);
  renumberPages(d);
  for (const item of pageItems(d, pageId)) {
    const copy: PageItem = {
      ...current(item),
      id: newId(),
      pageId: page.id,
      createdAt: t,
      updatedAt: t,
    };
    d.items[copy.id] = copy;
  }
}

export function movePage(d: D, pageId: string, dir: 1 | -1) {
  const i = d.pages.findIndex((p) => p.id === pageId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= d.pages.length) return;
  [d.pages[i], d.pages[j]] = [d.pages[j]!, d.pages[i]!];
  renumberPages(d);
}
