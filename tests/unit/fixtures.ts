import type { NewDiary, NewPageItem } from "@/lib/repository/DiaryRepository";
import type { Theme } from "@/lib/schema";

export const theme: Theme = {
  coverColor: "#8b5e3c",
  coverMaterial: "kraft",
  paperColor: "#fdf8ef",
  paperStyle: "dotted",
  inkColor: "#2b2b2b",
  accentColor: "#d9822b",
  fontHeading: "Fraunces",
  fontBody: "Lora",
  fontHandwriting: "Caveat",
  fontSizeBase: 16,
};

export const newDiary = (overrides: Partial<NewDiary> = {}): NewDiary => ({
  title: "Road Trip '26",
  subtitle: "",
  theme,
  pageSize: "a5",
  cover: { showTitle: true },
  sortOrder: 0,
  shareToken: null,
  ...overrides,
});

export const newLabel = (pageId: string): NewPageItem => ({
  pageId,
  type: "label",
  x: 0.1,
  y: 0.1,
  w: 0.5,
  h: 0.1,
  rotation: 0,
  z: 1,
  props: {
    text: "Day one",
    fontFamily: "Caveat",
    fontSize: 18,
    color: "#2b2b2b",
    align: "left",
    bold: false,
    italic: false,
    background: "none",
  },
});
