import { produce } from "immer";
import { describe, expect, it } from "vitest";
import { panCrop, zoomCrop } from "@/lib/editor/crop";
import {
  addPage,
  pageItems,
  photoBox,
  placePhotos,
  setPhotoProps,
  type Doc,
} from "@/lib/editor/operations";
import { newId } from "@/lib/ids";
import { PageItem } from "@/lib/schema";
import { newDiary } from "./fixtures";

const t = "2026-12-01T12:00:00.000Z";
const A5 = 1 / 1.414;

function docWithTemplate(template: "blank" | "stacked"): Doc {
  const diary = { ...newDiary(), id: newId(), createdAt: t, updatedAt: t };
  return produce<Doc>({ diary, pages: [], items: {} }, (d) => {
    addPage(d, 0, template);
  });
}

const landscape = { imageId: newId(), width: 4000, height: 3000 };
const portrait = { imageId: newId(), width: 3000, height: 4000 };

describe("photoBox", () => {
  it("matches the image's shape on the page", () => {
    const b = photoBox(landscape, A5);
    const onPageAspect = (b.w / b.h) * A5;
    expect(onPageAspect).toBeCloseTo(4 / 3);
    expect(b.x + b.w / 2).toBeCloseTo(0.5);
  });

  it("caps tall photos at 60% of the page height", () => {
    const tall = { imageId: newId(), width: 1000, height: 4000 };
    expect(photoBox(tall, A5).h).toBeCloseTo(0.6);
  });
});

describe("placePhotos", () => {
  it("fills empty slots first, in order, then places the rest freely", () => {
    const doc = docWithTemplate("stacked");
    const pageId = doc.pages[0]!.id;
    const slots = pageItems(doc, pageId).map((i) => i.id);
    let ids: string[] = [];
    const next = produce(doc, (d) => {
      ids = placePhotos(d, pageId, [landscape, portrait, landscape], A5);
    });

    expect(ids.slice(0, 2)).toEqual(slots);
    const items = pageItems(next, pageId);
    expect(items.every((i) => i.type === "photo")).toBe(true);
    expect(items).toHaveLength(3);
    items.forEach((i) => expect(PageItem.safeParse(i).success).toBe(true));
    // A filled slot keeps its box.
    expect(next.items[slots[0]!]).toMatchObject({ x: 0.1, y: 0.06, w: 0.8 });
  });

  it("puts dropped photos at the drop point, not into slots", () => {
    const doc = docWithTemplate("stacked");
    const pageId = doc.pages[0]!.id;
    let ids: string[] = [];
    const next = produce(doc, (d) => {
      ids = placePhotos(d, pageId, [portrait], A5, {
        point: { x: 0.3, y: 0.4 },
      });
    });
    const photo = next.items[ids[0]!]!;
    expect(photo.x + photo.w / 2).toBeCloseTo(0.3);
    expect(
      pageItems(next, pageId).filter((i) => i.type === "slot"),
    ).toHaveLength(2);
  });

  it("stacks new photos on top", () => {
    const doc = docWithTemplate("blank");
    const pageId = doc.pages[0]!.id;
    const next = produce(doc, (d) => {
      placePhotos(d, pageId, [landscape, landscape], A5);
    });
    expect(pageItems(next, pageId).map((i) => i.z)).toEqual([1, 2]);
  });
});

describe("replacing a placeholder photo", () => {
  it("swaps the image but keeps frame, box and layer; extras go on the page", () => {
    const doc = docWithTemplate("blank");
    const pageId = doc.pages[0]!.id;
    let photoId = "";
    const withPhoto = produce(doc, (d) => {
      photoId = placePhotos(d, pageId, [landscape], A5)[0]!;
      d.items[photoId]!.rotation = 7;
      setPhotoProps(d, photoId, {
        frameId: "polaroid",
        crop: { x: 0.1, y: 0.9, scale: 2 },
      });
    });
    const before = withPhoto.items[photoId]!;

    let ids: string[] = [];
    const next = produce(withPhoto, (d) => {
      ids = placePhotos(d, pageId, [portrait, landscape], A5, { photoId });
    });
    const after = next.items[photoId]!;

    expect(ids[0]).toBe(photoId);
    expect(after).toMatchObject({
      x: before.x,
      w: before.w,
      rotation: 7,
      z: before.z,
      props: {
        imageId: portrait.imageId,
        frameId: "polaroid",
        crop: { x: 0.5, y: 0.5, scale: 1 },
      },
    });
    expect(pageItems(next, pageId)).toHaveLength(2);
  });
});

describe("crop", () => {
  const frame = { width: 200, height: 200 };
  const crop = { x: 0.5, y: 0.5, scale: 1 };

  it("pans along the axis where a cover-fit image overflows", () => {
    // 4:3 image in a square frame: 266.7px wide, so 66.7px of slack in x, none in y.
    const panned = panCrop(crop, -33.33, 50, frame, 4 / 3);
    expect(panned.x).toBeCloseTo(1);
    expect(panned.y).toBe(0.5);
  });

  it("can pan both ways once zoomed, and clamps to the edges", () => {
    const zoomed = { ...crop, scale: 2 };
    const panned = panCrop(zoomed, 1000, 1000, frame, 1);
    expect(panned).toMatchObject({ x: 0, y: 0 });
  });

  it("clamps zoom to 1–3", () => {
    expect(zoomCrop(crop, 5).scale).toBe(3);
    expect(zoomCrop(crop, 0.2).scale).toBe(1);
  });
});
