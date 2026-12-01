import { describe, expect, it } from "vitest";
import { Diary, PageItem } from "@/lib/schema";
import { newDiary, newLabel } from "./fixtures";

const ids = {
  id: "8f1c2a4e-3b5d-4f6a-9c7e-1d2b3a4c5e6f",
  pageId: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
};
const t = "2026-12-01T12:00:00.000Z";
const label = {
  ...newLabel(ids.pageId),
  id: ids.id,
  createdAt: t,
  updatedAt: t,
};

describe("PageItem schema", () => {
  it("accepts a valid label", () => {
    expect(PageItem.parse(label)).toEqual(label);
  });

  it("rejects positions outside 0–1", () => {
    expect(PageItem.safeParse({ ...label, x: 1.5 }).success).toBe(false);
    expect(PageItem.safeParse({ ...label, w: -0.1 }).success).toBe(false);
  });

  it("rejects props that don't match the item type", () => {
    expect(PageItem.safeParse({ ...label, type: "sticker" }).success).toBe(
      false,
    );
  });

  it("accepts an empty slot", () => {
    expect(
      PageItem.safeParse({ ...label, type: "slot", props: {} }).success,
    ).toBe(true);
  });
});

describe("Diary schema", () => {
  const diary = { ...newDiary(), id: ids.id, createdAt: t, updatedAt: t };

  it("accepts a valid diary", () => {
    expect(Diary.parse(diary)).toEqual(diary);
  });

  it("rejects a bad color and an out-of-range font size", () => {
    expect(
      Diary.safeParse({ ...diary, theme: { ...diary.theme, inkColor: "red" } })
        .success,
    ).toBe(false);
    expect(
      Diary.safeParse({ ...diary, theme: { ...diary.theme, fontSizeBase: 40 } })
        .success,
    ).toBe(false);
  });
});
