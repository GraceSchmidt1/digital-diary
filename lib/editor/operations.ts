import { current, type Draft } from "immer";
import { newId, nowIso } from "@/lib/ids";
import type { Diary, Page, PageItem, PhotoProps } from "@/lib/schema";
import { DEFAULT_CROP } from "./crop";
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

// Photos

export const DEFAULT_FRAME = "classic";
const PHOTO_WIDTH = 0.5;
const MAX_PHOTO_HEIGHT = 0.6;
const CASCADE = 0.04;

export interface PlacedImage {
  imageId: string;
  width: number;
  height: number;
}

/** Where to put new photos. Default: the page's empty slots, then the centre. */
export interface PlaceTarget {
  slotId?: string;
  /** A photo whose image the first new photo replaces (frame, box and layer are kept). */
  photoId?: string;
  /** Drop point, as page fractions. Photos go here instead of into slots. */
  point?: { x: number; y: number };
}

const newPhotoProps = (imageId: string): PhotoProps => ({
  imageId,
  frameId: DEFAULT_FRAME,
  crop: { ...DEFAULT_CROP },
  flipped: false,
  back: { note: "" },
});

/** A box shaped like the image, centred on (cx, cy). `pageAspect` = page width ÷ height. */
export function photoBox(
  image: PlacedImage,
  pageAspect: number,
  cx = 0.5,
  cy = 0.5,
): Box {
  const imageAspect = image.width / image.height;
  let w = PHOTO_WIDTH;
  let h = (w * pageAspect) / imageAspect;
  if (h > MAX_PHOTO_HEIGHT) {
    h = MAX_PHOTO_HEIGHT;
    w = (h * imageAspect) / pageAspect;
  }
  return clampBox({ x: cx - w / 2, y: cy - h / 2, w, h, rotation: 0 });
}

/** Turns an empty slot into a photo with the same box and id. */
export function fillSlot(d: D, slotId: string, imageId: string): boolean {
  const slot = d.items[slotId];
  if (slot?.type !== "slot") return false;
  d.items[slotId] = {
    ...current(slot),
    type: "photo",
    props: newPhotoProps(imageId),
    updatedAt: nowIso(),
  };
  return true;
}

/** Swaps a photo's image, keeping its frame and box. The crop resets for the new image. */
export function replacePhotoImage(d: D, id: string, imageId: string): boolean {
  const item = d.items[id];
  if (item?.type !== "photo") return false;
  item.props.imageId = imageId;
  item.props.crop = { ...DEFAULT_CROP };
  return true;
}

/** Adds photos to a page (see PlaceTarget). Returns the ids of the placed items. */
export function placePhotos(
  d: D,
  pageId: string,
  images: PlacedImage[],
  pageAspect: number,
  target: PlaceTarget = {},
): string[] {
  const ids: string[] = [];
  const queue = [...images];
  if (target.photoId) {
    const first = queue.shift();
    if (first && replacePhotoImage(d, target.photoId, first.imageId)) {
      ids.push(target.photoId);
    } else if (first) {
      queue.unshift(first);
    }
  }

  const slots =
    target.point || target.photoId
      ? []
      : target.slotId
        ? [target.slotId]
        : pageItems(d, pageId)
            .filter((i) => i.type === "slot")
            .map((i) => i.id);

  let free = 0;
  for (const image of queue) {
    const slotId = slots.shift();
    if (slotId && fillSlot(d, slotId, image.imageId)) {
      ids.push(slotId);
      continue;
    }
    const t = nowIso();
    const offset = free++ * CASCADE;
    const center = target.point ?? { x: 0.5, y: 0.5 };
    const item: PageItem = {
      ...photoBox(image, pageAspect, center.x + offset, center.y + offset),
      id: newId(),
      pageId,
      type: "photo",
      z: (pageItems(d, pageId).at(-1)?.z ?? 0) + 1,
      props: newPhotoProps(image.imageId),
      createdAt: t,
      updatedAt: t,
    };
    d.items[item.id] = item;
    ids.push(item.id);
  }
  return ids;
}

export function setPhotoProps(d: D, id: string, patch: Partial<PhotoProps>) {
  const item = d.items[id];
  if (item?.type === "photo") Object.assign(item.props, patch);
}
