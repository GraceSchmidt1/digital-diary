import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Autosaver, diffDocs, type SaveStatus } from "@/lib/editor/autosave";
import {
  addPage,
  deletePage,
  setItemBox,
  type Doc,
} from "@/lib/editor/operations";
import { LocalRepository } from "@/lib/repository/LocalRepository";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";
import { createEditorStore } from "@/lib/store/editorStore";

let repo: LocalRepository;

beforeEach(() => {
  repo = new LocalRepository(`test-${crypto.randomUUID()}`);
});
afterEach(() => repo.destroy());

async function loadDoc(): Promise<Doc> {
  await ensureSampleDiary(repo);
  const [diary] = await repo.listDiaries();
  const pages = await repo.listPages(diary!.id);
  const items = (
    await Promise.all(pages.map((p) => repo.listItems(p.id)))
  ).flat();
  return {
    diary: diary!,
    pages,
    items: Object.fromEntries(items.map((i) => [i.id, i])),
  };
}

/** Reads back what's stored, ignoring timestamps. */
async function stored(diaryId: string) {
  const pages = await repo.listPages(diaryId);
  const items = (
    await Promise.all(pages.map((p) => repo.listItems(p.id)))
  ).flat();
  return {
    pageIds: pages.map((p) => p.id),
    items: Object.fromEntries(
      items.map(({ updatedAt: _u, createdAt: _c, ...i }) => [i.id, i]),
    ),
  };
}

describe("diffDocs", () => {
  it("finds only what changed", async () => {
    const doc = await loadDoc();
    const store = createEditorStore(doc);
    const item = Object.values(doc.items)[0]!;
    store.getState().commit((d) => setItemBox(d, item.id, { ...item, x: 0.5 }));

    const diff = diffDocs(doc, store.getState().doc);
    expect(diff.putItems.map((i) => i.id)).toEqual([item.id]);
    expect(diff.putPages).toEqual([]);
    expect(diff.diary).toBeUndefined();
  });
});

describe("Autosaver", () => {
  it("persists edits, new pages and deletes so a reload matches the editor", async () => {
    const doc = await loadDoc();
    const store = createEditorStore(doc);
    const statuses: SaveStatus[] = [];
    const saver = new Autosaver(
      repo,
      () => store.getState().doc,
      doc,
      (s) => statuses.push(s),
      10_000,
    );

    const item = Object.values(doc.items)[0]!;
    store
      .getState()
      .commit((d) =>
        setItemBox(d, item.id, { ...item, x: 0.42, rotation: 12 }),
      );
    store.getState().commit((d) => addPage(d, 0, "stacked"));
    store.getState().commit((d) => deletePage(d, doc.pages[3]!.id));
    store.getState().commit((d) => {
      d.diary.title = "Renamed";
    });
    saver.schedule();
    await saver.flush();

    const next = store.getState().doc;
    const saved = await stored(doc.diary.id);
    expect(saved.pageIds).toEqual(next.pages.map((p) => p.id));
    expect(Object.keys(saved.items).sort()).toEqual(
      Object.keys(next.items).sort(),
    );
    expect(saved.items[item.id]).toMatchObject({ x: 0.42, rotation: 12 });
    expect((await repo.getDiary(doc.diary.id))?.title).toBe("Renamed");
    expect(statuses.at(-1)).toBe("saved");
  });

  it("does nothing when nothing changed", async () => {
    const doc = await loadDoc();
    const statuses: SaveStatus[] = [];
    const saver = new Autosaver(
      repo,
      () => doc,
      doc,
      (s) => statuses.push(s),
    );
    await saver.flush();
    expect(statuses).toEqual([]);
  });
});
