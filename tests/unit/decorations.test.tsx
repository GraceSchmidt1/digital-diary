import { produce } from "immer";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  LabelItem,
  labelStyle,
  PhotoItem,
  StickerItem,
  TapeItem,
} from "@/components/items/items";
import { getSticker, STICKERS } from "@/components/stickers/stickers";
import {
  addLabel,
  addPage,
  addSticker,
  addTape,
  pageItems,
  setItemProps,
  type Doc,
} from "@/lib/editor/operations";
import { DEFAULT_CROP } from "@/lib/editor/crop";
import { newId } from "@/lib/ids";
import { PageItem, type LabelProps, type PhotoProps } from "@/lib/schema";
import { cqw } from "@/lib/theme/tokens";
import { newDiary } from "./fixtures";

const t = "2026-12-01T12:00:00.000Z";
const A5 = 1 / 1.414;

function blankDoc(): Doc {
  const diary = { ...newDiary(), id: newId(), createdAt: t, updatedAt: t };
  return produce<Doc>({ diary, pages: [], items: {} }, (d) => {
    addPage(d, 0, "blank");
  });
}

describe("adding labels, stickers and tape", () => {
  it("creates valid items on top of the stack", () => {
    const doc = blankDoc();
    const pageId = doc.pages[0]!.id;
    const ids: string[] = [];
    const next = produce(doc, (d) => {
      ids.push(addLabel(d, pageId));
      ids.push(addSticker(d, pageId, "heart", A5));
      ids.push(addTape(d, pageId));
    });
    const items = pageItems(next, pageId);
    expect(items.map((i) => i.id)).toEqual(ids);
    expect(items.map((i) => i.z)).toEqual([1, 2, 3]);
    items.forEach((i) => expect(PageItem.safeParse(i).success).toBe(true));
  });

  it("uses the theme for new labels and tape", () => {
    const doc = blankDoc();
    const pageId = doc.pages[0]!.id;
    let labelId = "";
    let tapeId = "";
    const next = produce(doc, (d) => {
      labelId = addLabel(d, pageId);
      tapeId = addTape(d, pageId);
    });
    expect(next.items[labelId]).toMatchObject({
      props: {
        fontFamily: doc.diary.theme.fontHandwriting,
        color: doc.diary.theme.inkColor,
      },
    });
    expect(next.items[tapeId]).toMatchObject({
      props: { color: doc.diary.theme.accentColor },
    });
  });

  it("makes stickers square on the page", () => {
    const doc = blankDoc();
    let id = "";
    const next = produce(doc, (d) => {
      id = addSticker(d, doc.pages[0]!.id, "sun", A5);
    });
    const s = next.items[id]!;
    expect((s.w / s.h) * A5).toBeCloseTo(1);
  });

  it("only patches props of the matching type", () => {
    const doc = blankDoc();
    const pageId = doc.pages[0]!.id;
    let id = "";
    const withLabel = produce(doc, (d) => {
      id = addLabel(d, pageId);
    });
    const next = produce(withLabel, (d) => {
      setItemProps(d, id, "label", { text: "Hello", bold: true });
      setItemProps(d, id, "tape", { pattern: "dots" });
    });
    expect(next.items[id]).toMatchObject({
      props: { text: "Hello", bold: true },
    });
    expect(PageItem.safeParse(next.items[id]).success).toBe(true);
  });
});

describe("flip card", () => {
  const photo = (flipped: boolean): PhotoProps => ({
    imageId: newId(),
    frameId: "polaroid",
    crop: DEFAULT_CROP,
    flipped,
    back: {
      note: "Best swim ever",
      date: "2026-06-12",
      location: "Lake Powell",
    },
  });

  it("shows the front and hides the back from screen readers", () => {
    const html = renderToStaticMarkup(
      <PhotoItem props={photo(false)} src="blob:x" />,
    );
    expect(html).toMatch(/aria-hidden="false"[^>]*>[\s\S]*<img/);
    expect(html).toMatch(/aria-hidden="true"[^>]*>[\s\S]*Best swim ever/);
    expect(html).not.toContain('rotateY(180deg)"');
  });

  it("turns over when flipped and shows the note, place and date", () => {
    const html = renderToStaticMarkup(
      <PhotoItem props={photo(true)} src="blob:x" />,
    );
    expect(html).toContain("transform:rotateY(180deg)");
    expect(html).toContain("Lake Powell · 2026-06-12");
    expect(html).toMatch(/aria-hidden="false"[^>]*>[\s\S]*Best swim ever/);
  });
});

describe("labels", () => {
  const props: LabelProps = {
    text: "Day one\nhit the road",
    fontFamily: "Caveat",
    fontSize: 20,
    color: "#112233",
    align: "right",
    bold: true,
    italic: false,
    background: "none",
  };

  it("sizes text relative to the page and wraps at the box width", () => {
    const style = labelStyle(props);
    expect(style.fontSize).toBe(`calc(${cqw(20)} * var(--font-scale, 1))`);
    const html = renderToStaticMarkup(<LabelItem props={props} />);
    expect(html).toContain("whitespace-pre-wrap");
    expect(html).toContain("break-words");
    expect(html).toContain("Day one\nhit the road");
  });

  it("uses dark text on paper and sticky backgrounds", () => {
    expect(
      labelStyle({ ...props, background: "sticky" }).color,
    ).toBeUndefined();
    expect(labelStyle(props).color).toBe("#112233");
  });
});

describe("stickers and tape", () => {
  it("has 12 stickers with unique ids", () => {
    expect(STICKERS).toHaveLength(12);
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(12);
    expect(getSticker("missing").id).toBe("star");
  });

  it.each(STICKERS.map((s) => s.id))("%s renders with its colour", (id) => {
    const html = renderToStaticMarkup(
      <StickerItem props={{ stickerId: id, color: "#ff0000" }} />,
    );
    expect(html).toContain("<svg");
    expect(html).toContain("color:#ff0000");
  });

  it("falls back to the theme accent", () => {
    const html = renderToStaticMarkup(
      <StickerItem props={{ stickerId: "moon" }} />,
    );
    expect(html).toContain("var(--accent-color)");
  });

  it("renders tape with torn ends", () => {
    const html = renderToStaticMarkup(
      <TapeItem props={{ pattern: "dots", color: "#88aacc" }} />,
    );
    expect(html).toContain("background-color:#88aacc");
    expect(html).toContain("conic-gradient");
  });
});
