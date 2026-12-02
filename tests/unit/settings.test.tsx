import "fake-indexeddb/auto";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PageRenderer } from "@/components/diary/PageRenderer";
import { Autosaver } from "@/lib/editor/autosave";
import {
  applyTheme,
  setCover,
  setDiaryText,
  setPageBackground,
  setPageSize,
  setTheme,
  type Doc,
} from "@/lib/editor/operations";
import { LocalRepository } from "@/lib/repository/LocalRepository";
import { Theme } from "@/lib/schema";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";
import { createEditorStore } from "@/lib/store/editorStore";
import { PRESET_IDS, PRESETS } from "@/lib/theme/presets";
import { FONT_NAMES, resolvePaper } from "@/lib/theme/tokens";

let repo: LocalRepository;

beforeEach(() => {
  repo = new LocalRepository(`test-${crypto.randomUUID()}`);
});
afterEach(() => repo.destroy());

async function load(): Promise<Doc> {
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

describe("presets", () => {
  it("has 5 valid presets that only use loaded fonts", () => {
    expect(PRESET_IDS).toHaveLength(5);
    for (const id of PRESET_IDS) {
      const theme = PRESETS[id].theme;
      expect(Theme.safeParse(theme).success).toBe(true);
      for (const font of [
        theme.fontHeading,
        theme.fontBody,
        theme.fontHandwriting,
      ]) {
        expect(FONT_NAMES).toContain(font);
      }
    }
  });

  it("has the 8 curated fonts", () => {
    expect(FONT_NAMES).toHaveLength(8);
  });
});

describe("page overrides", () => {
  it("merges into the page, wins over the theme, and resets", async () => {
    const doc = await load();
    const store = createEditorStore(doc);
    const pageId = doc.pages[1]!.id;
    const page = () => store.getState().doc.pages[1]!;

    store
      .getState()
      .commit((d) => setPageBackground(d, pageId, { paperStyle: "grid" }));
    store
      .getState()
      .commit((d) => setPageBackground(d, pageId, { paperColor: "#123456" }));
    expect(page().background).toEqual({
      paperStyle: "grid",
      paperColor: "#123456",
    });
    expect(resolvePaper(doc.diary.theme, page().background)).toEqual({
      style: "grid",
      color: "#123456",
    });

    store.getState().commit((d) => setPageBackground(d, pageId, null));
    expect(page().background).toBeNull();
  });
});

describe("page size", () => {
  it("keeps every item's position and size relative to the page", async () => {
    const doc = await load();
    const store = createEditorStore(doc);
    store.getState().commit((d) => setPageSize(d, "landscape"));
    const next = store.getState().doc;

    expect(next.diary.pageSize).toBe("landscape");
    expect(next.items).toBe(doc.items);

    // The rendered layout (percentages) is identical; only the page shape changes.
    const render = (d: Doc) =>
      renderToStaticMarkup(
        <PageRenderer
          page={d.pages[0]!}
          items={Object.values(d.items).filter(
            (i) => i.pageId === d.pages[0]!.id,
          )}
          theme={d.diary.theme}
          pageSize={d.diary.pageSize}
          images={{}}
        />,
      );
    const positions = (html: string) =>
      html.match(/left:[\d.]+%;top:[\d.]+%;width:[\d.]+%;height:[\d.]+%/g);
    const before = render(doc);
    const after = render(next);
    expect(positions(after)).toEqual(positions(before));
    expect(before).toContain("aspect-ratio:0.707");
    expect(after).toContain("aspect-ratio:1.414");
  });
});

describe("persistence", () => {
  it("saves theme, page size, cover, title and page paper", async () => {
    const doc = await load();
    const store = createEditorStore(doc);
    const saver = new Autosaver(
      repo,
      () => store.getState().doc,
      doc,
      () => {},
    );
    const pageId = doc.pages[0]!.id;
    const s = store.getState();
    s.commit((d) => applyTheme(d, PRESETS.beach.theme));
    s.commit((d) => setTheme(d, { accentColor: "#010203", fontSizeBase: 24 }));
    s.commit((d) => setPageSize(d, "square"));
    s.commit((d) => setCover(d, { showTitle: false }));
    s.commit((d) => setDiaryText(d, { title: "Summer", subtitle: "July" }));
    s.commit((d) => setPageBackground(d, pageId, { paperStyle: "dotted" }));
    saver.schedule();
    await saver.flush();

    const saved = (await load()).diary;
    expect(saved).toMatchObject({
      title: "Summer",
      subtitle: "July",
      pageSize: "square",
      cover: { showTitle: false },
      theme: {
        ...PRESETS.beach.theme,
        accentColor: "#010203",
        fontSizeBase: 24,
      },
    });
    expect((await repo.listPages(doc.diary.id))[0]!.background).toEqual({
      paperStyle: "dotted",
    });
  });
});
