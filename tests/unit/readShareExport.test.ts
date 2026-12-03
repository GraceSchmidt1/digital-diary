import { describe, expect, it } from "vitest";
import { buildPdf, pdfPageSize } from "@/lib/export/pdf";
import { leafKeyframes, readerViews, turnBetween } from "@/lib/reader/views";
import { PageSize } from "@/lib/schema";
import { newShareToken, SHARE_TOKEN_PATTERN, shareUrl } from "@/lib/share";
import { PAGE_ASPECT } from "@/lib/theme/tokens";

const page = (index: number) => ({ kind: "page" as const, index });
const cover = { kind: "cover" as const };

describe("reader views", () => {
  it("one-up: cover, then each page", () => {
    expect(readerViews(3, false)).toEqual([
      [cover],
      [page(0)],
      [page(1)],
      [page(2)],
    ]);
  });

  it("two-up: closed cover on the right, then spreads 1–2, 3–4…", () => {
    expect(readerViews(3, true)).toEqual([
      [null, cover],
      [page(0), page(1)],
      [page(2), null],
    ]);
  });

  it("forward turn: right page turns over, revealing the next spread", () => {
    const [a, b] = readerViews(4, true).slice(1);
    const turn = turnBetween(a!, b!, 1);
    expect(turn).toMatchObject({
      base: [page(0), page(3)],
      front: page(1),
      back: page(2),
      side: "right",
    });
    expect(leafKeyframes(turn).map((k) => k.transform)).toEqual([
      "rotateY(0deg)",
      "rotateY(-180deg)",
    ]);
  });

  it("backward turn mirrors it on the left", () => {
    const [a, b] = readerViews(4, true).slice(1);
    const turn = turnBetween(b!, a!, -1);
    expect(turn).toMatchObject({
      base: [page(0), page(3)],
      front: page(2),
      back: page(1),
      side: "left",
    });
  });
});

describe("share tokens", () => {
  it("are 32 URL-safe characters and unique", () => {
    const tokens = new Set(Array.from({ length: 100 }, newShareToken));
    expect(tokens.size).toBe(100);
    for (const t of tokens) expect(t).toMatch(SHARE_TOKEN_PATTERN);
  });

  it("reject anything else", () => {
    for (const bad of [
      "",
      "abc",
      "../../etc",
      "a".repeat(33),
      "a b".repeat(11),
    ]) {
      expect(bad).not.toMatch(SHARE_TOKEN_PATTERN);
    }
    expect(shareUrl("https://x.dev", "tok")).toBe("https://x.dev/share/tok");
  });
});

// A 1×1 JPEG.
const JPEG =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

describe("PDF export", () => {
  it.each(PageSize.options)(
    "%s: one page per diary page, at the page's aspect ratio",
    (size) => {
      const pdf = buildPdf([JPEG, JPEG, JPEG], size);
      expect(pdf.getNumberOfPages()).toBe(3);
      for (let i = 1; i <= 3; i++) {
        pdf.setPage(i);
        const w = pdf.internal.pageSize.getWidth();
        const h = pdf.internal.pageSize.getHeight();
        expect(w / h).toBeCloseTo(PAGE_ASPECT[size], 2);
      }
      const { width, height } = pdfPageSize(size);
      expect(width / height).toBeCloseTo(PAGE_ASPECT[size], 6);
    },
  );
});
