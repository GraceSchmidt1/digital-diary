import { describe, expect, it } from "vitest";
import {
  addPage,
  deleteItem,
  deletePage,
  duplicateItem,
  duplicatePage,
  movePage,
  pageItems,
  setItemBox,
  shiftLayer,
  type Doc,
} from "@/lib/editor/operations";
import { TEMPLATE_IDS, TEMPLATES } from "@/lib/editor/templates";
import { newId } from "@/lib/ids";
import { Page, PageItem } from "@/lib/schema";
import { createEditorStore, HISTORY_LIMIT } from "@/lib/store/editorStore";
import { newDiary, newLabel } from "./fixtures";

const t = "2026-12-01T12:00:00.000Z";

function makeDoc(): Doc {
  const diary = { ...newDiary(), id: newId(), createdAt: t, updatedAt: t };
  const page = (position: number): Page => ({
    id: newId(),
    diaryId: diary.id,
    position,
    background: null,
    createdAt: t,
    updatedAt: t,
  });
  const pages = [page(0), page(1)];
  const items = [1, 2, 3].map(
    (z) =>
      ({
        ...newLabel(pages[0]!.id),
        id: newId(),
        z,
        createdAt: t,
        updatedAt: t,
      }) as PageItem,
  );
  return {
    diary,
    pages,
    items: Object.fromEntries(items.map((i) => [i.id, i])),
  };
}

const firstItem = (doc: Doc) => pageItems(doc, doc.pages[0]!.id)[0]!;

describe("undo / redo", () => {
  it("undoes and redoes 50 steps", () => {
    const store = createEditorStore(makeDoc());
    const id = firstItem(store.getState().doc).id;

    for (let i = 1; i <= 50; i++) {
      store.getState().commit((d) =>
        setItemBox(d, id, {
          x: i / 100,
          y: 0.1,
          w: 0.5,
          h: 0.1,
          rotation: 0,
        }),
      );
    }
    expect(store.getState().doc.items[id]!.x).toBeCloseTo(0.5);

    for (let i = 0; i < 50; i++) store.getState().undo();
    expect(store.getState().doc.items[id]!.x).toBeCloseTo(0.1);
    expect(store.getState().past).toHaveLength(0);

    for (let i = 0; i < 50; i++) store.getState().redo();
    expect(store.getState().doc.items[id]!.x).toBeCloseTo(0.5);
  });

  it("caps history and clears redo after a new edit", () => {
    const store = createEditorStore(makeDoc());
    const id = firstItem(store.getState().doc).id;
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) {
      store.getState().commit((d) =>
        setItemBox(d, id, {
          x: (i % 50) / 100 + 0.01,
          y: 0.1,
          w: 0.5,
          h: 0.1,
          rotation: i,
        }),
      );
    }
    expect(store.getState().past).toHaveLength(HISTORY_LIMIT);

    store.getState().undo();
    store.getState().commit((d) => deleteItem(d, id));
    expect(store.getState().future).toHaveLength(0);
  });

  it("records a whole drag as one step, and nothing for a no-op", () => {
    const store = createEditorStore(makeDoc());
    const id = firstItem(store.getState().doc).id;
    const s = store.getState;

    s().beginGesture();
    s().endGesture();
    expect(s().past).toHaveLength(0);

    s().beginGesture();
    for (let i = 1; i <= 10; i++)
      s().live((d) =>
        setItemBox(d, id, { x: i / 20, y: 0.1, w: 0.5, h: 0.1, rotation: 0 }),
      );
    s().endGesture();
    expect(s().past).toHaveLength(1);
    s().undo();
    expect(s().doc.items[id]!.x).toBeCloseTo(0.1);
  });
});

describe("item operations", () => {
  it("duplicates on top with an offset and a new id", () => {
    const store = createEditorStore(makeDoc());
    const src = firstItem(store.getState().doc);
    let copyId: string | undefined;
    store.getState().commit((d) => {
      copyId = duplicateItem(d, src.id);
    });
    const copy = store.getState().doc.items[copyId!]!;
    expect(PageItem.safeParse(copy).success).toBe(true);
    expect(copy.z).toBe(4);
    expect(copy.x).toBeCloseTo(src.x + 0.03);
  });

  it("moves layers one step and keeps z values 1..n", () => {
    const store = createEditorStore(makeDoc());
    const doc = store.getState().doc;
    const bottom = firstItem(doc);
    store.getState().commit((d) => shiftLayer(d, bottom.id, 1));
    const zs = pageItems(store.getState().doc, doc.pages[0]!.id).map(
      (i) => i.z,
    );
    expect(zs).toEqual([1, 2, 3]);
    expect(store.getState().doc.items[bottom.id]!.z).toBe(2);

    // Already at the bottom: no change, no history entry.
    const before = store.getState().past.length;
    const top = pageItems(store.getState().doc, doc.pages[0]!.id)[0]!;
    store.getState().commit((d) => shiftLayer(d, top.id, -1));
    expect(store.getState().past).toHaveLength(before);
  });
});

describe("page operations", () => {
  it("adds a page from a template with valid slots and renumbers positions", () => {
    const store = createEditorStore(makeDoc());
    store.getState().commit((d) => addPage(d, 1, "grid"));
    const { pages, items } = store.getState().doc;
    expect(pages.map((p) => p.position)).toEqual([0, 1, 2]);
    const slots = pageItems({ items }, pages[1]!.id);
    expect(slots).toHaveLength(4);
    slots.forEach((s) => expect(PageItem.safeParse(s).success).toBe(true));
  });

  it("duplicates a page with copies of its items", () => {
    const store = createEditorStore(makeDoc());
    const original = store.getState().doc.pages[0]!;
    store.getState().commit((d) => duplicatePage(d, original.id));
    const { pages, items } = store.getState().doc;
    expect(pages).toHaveLength(3);
    expect(pageItems({ items }, pages[1]!.id)).toHaveLength(3);
    expect(pageItems({ items }, original.id)).toHaveLength(3);
  });

  it("moves pages and refuses to move past the ends", () => {
    const store = createEditorStore(makeDoc());
    const [a, b] = store.getState().doc.pages;
    store.getState().commit((d) => movePage(d, a!.id, 1));
    expect(store.getState().doc.pages.map((p) => p.id)).toEqual([b!.id, a!.id]);
    const before = store.getState().doc;
    store.getState().commit((d) => movePage(d, a!.id, 1));
    expect(store.getState().doc).toBe(before);
  });

  it("deletes a page with its items, but never the last page", () => {
    const store = createEditorStore(makeDoc());
    const [a, b] = store.getState().doc.pages;
    store.getState().commit((d) => deletePage(d, a!.id));
    expect(store.getState().doc.pages.map((p) => p.id)).toEqual([b!.id]);
    expect(store.getState().doc.pages[0]!.position).toBe(0);
    expect(Object.keys(store.getState().doc.items)).toHaveLength(0);

    store.getState().commit((d) => deletePage(d, b!.id));
    expect(store.getState().doc.pages).toHaveLength(1);
  });

  it("every template fits on the page", () => {
    for (const id of TEMPLATE_IDS) {
      for (const [x, y, w, h] of TEMPLATES[id].slots) {
        expect(x + w).toBeLessThanOrEqual(1);
        expect(y + h).toBeLessThanOrEqual(1);
      }
    }
  });
});
