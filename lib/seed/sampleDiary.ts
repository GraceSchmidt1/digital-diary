import type {
  DiaryRepository,
  DistributiveOmit,
  NewPageItem,
} from "@/lib/repository/DiaryRepository";
import type { Diary, LabelProps } from "@/lib/schema";
import { DEFAULT_CROP } from "@/lib/editor/crop";
import { PRESETS } from "@/lib/theme/presets";
import { placeholderBlob, placeholderSvg } from "./placeholder";

type SeedItem = DistributiveOmit<NewPageItem, "pageId">;
type Box = Pick<NewPageItem, "x" | "y" | "w" | "h" | "rotation" | "z">;
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  rotation = 0,
  z = 1,
): Box => ({
  x,
  y,
  w,
  h,
  rotation,
  z,
});

const PHOTOS = {
  highway: {
    label: "Desert highway",
    sky: "#f2a65a",
    ground: "#a0522d",
    sun: "#ffe08a",
  },
  canyon: {
    label: "Canyon",
    sky: "#e9805c",
    ground: "#8c3b2b",
    sun: "#fff0b3",
  },
  lake: { label: "Lake", sky: "#7fb7d9", ground: "#2f6f5e", sun: "#fffbe0" },
  diner: { label: "Diner", sky: "#c7a6d9", ground: "#6b4c7a", sun: "#ffd6e0" },
  motel: { label: "Motel", sky: "#5e7fb8", ground: "#2b3a55", sun: "#ffe7a0" },
  sunset: {
    label: "Sunset",
    sky: "#f07b52",
    ground: "#3d2b3d",
    sun: "#ffd27a",
  },
};
type PhotoKey = keyof typeof PHOTOS;

const NOTES: Record<PhotoKey, string> = {
  highway: "Windows down, playlist on repeat.",
  canyon: "So quiet you could hear the wind.",
  lake: "Coldest, best swim of the trip.",
  diner: "Pie for breakfast. No regrets.",
  motel: "Neon sign buzzed all night.",
  sunset: "Last light over the mesa.",
};

const label = (
  text: string,
  overrides: Partial<LabelProps> = {},
): LabelProps => ({
  text,
  fontFamily: "Caveat",
  fontSize: 22,
  color: "#3b2f2f",
  align: "left",
  bold: false,
  italic: false,
  background: "none",
  ...overrides,
});

/** Creates the "Road Trip '26" demo diary. Returns it once all pages and items exist. */
export async function createSampleDiary(repo: DiaryRepository): Promise<Diary> {
  const theme = structuredClone(PRESETS.kraft.theme);
  const diary = await repo.createDiary({
    title: "Road Trip '26",
    subtitle: "June 2026",
    theme,
    pageSize: "a5",
    cover: { showTitle: true },
    sortOrder: 0,
    shareToken: null,
  });

  const imageIds = {} as Record<PhotoKey, string>;
  for (const key of Object.keys(PHOTOS) as PhotoKey[]) {
    const blob = placeholderBlob(placeholderSvg(PHOTOS[key]));
    const image = await repo.saveImage({
      display: blob,
      thumb: blob,
      width: 800,
      height: 600,
    });
    imageIds[key] = image.id;
  }

  const photo = (key: PhotoKey, b: Box, frameId: string): SeedItem => ({
    ...b,
    type: "photo",
    props: {
      imageId: imageIds[key],
      frameId,
      crop: { ...DEFAULT_CROP },
      flipped: false,
      back: { note: NOTES[key] },
    },
  });

  const pages: SeedItem[][] = [
    [
      {
        ...box(0.1, 0.06, 0.8, 0.1),
        type: "label",
        props: label("Road Trip '26", {
          fontFamily: theme.fontHeading,
          fontSize: 30,
          align: "center",
          color: theme.inkColor,
        }),
      },
      photo("highway", box(0.12, 0.2, 0.76, 0.4, -2, 2), "polaroid"),
      {
        ...box(0.39, 0.18, 0.22, 0.04, -4, 3),
        type: "tape",
        props: { pattern: "stripes", color: theme.accentColor },
      },
      {
        ...box(0.78, 0.13, 0.12, 0.085, 10, 3),
        type: "sticker",
        props: { stickerId: "star" },
      },
      {
        ...box(0.15, 0.66, 0.7, 0.08, 1),
        type: "label",
        props: label("Day 1 — hit the road!", {
          background: "paper",
          align: "center",
        }),
      },
    ],
    [
      photo("canyon", box(0.1, 0.08, 0.55, 0.32, 3, 1), "taped"),
      photo("lake", box(0.35, 0.45, 0.55, 0.32, -3, 2), "classic"),
      {
        ...box(0.5, 0.06, 0.2, 0.035, 8, 3),
        type: "tape",
        props: { pattern: "dots", color: "#6a8caf" },
      },
      {
        ...box(0.06, 0.56, 0.3, 0.13, -6, 3),
        type: "label",
        props: label("Best swim ever!", { background: "sticky", fontSize: 20 }),
      },
    ],
    [
      {
        ...box(0.5, 0.05, 0.45, 0.08),
        type: "label",
        props: label("Somewhere in Utah", { align: "right" }),
      },
      photo("diner", box(0.06, 0.1, 0.45, 0.26, -5, 1), "stamp"),
      photo("motel", box(0.5, 0.22, 0.45, 0.26, 4, 2), "film"),
      photo("sunset", box(0.2, 0.54, 0.6, 0.34, -1, 3), "deckled"),
    ],
    [
      {
        ...box(0.1, 0.06, 0.8, 0.08),
        type: "label",
        props: label("Still to fill…", { align: "center" }),
      },
      { ...box(0.1, 0.18, 0.8, 0.35), type: "slot", props: {} },
      { ...box(0.1, 0.58, 0.8, 0.35), type: "slot", props: {} },
    ],
  ];

  for (const [position, items] of pages.entries()) {
    const page = await repo.createPage({
      diaryId: diary.id,
      position,
      background: null,
    });
    for (const item of items) {
      await repo.createItem({ ...item, pageId: page.id });
    }
  }
  return diary;
}

const pending = new WeakMap<DiaryRepository, Promise<void>>();

/**
 * Creates the sample diary if the library is empty. Safe to call concurrently
 * (React runs effects twice in dev), since calls on the same repository share one run.
 */
export function ensureSampleDiary(repo: DiaryRepository): Promise<void> {
  let run = pending.get(repo);
  if (!run) {
    run = (async () => {
      if ((await repo.listDiaries()).length === 0)
        await createSampleDiary(repo);
    })();
    pending.set(repo, run);
  }
  return run;
}
