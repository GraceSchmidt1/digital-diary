import { newId, nowIso } from "@/lib/ids";
import type { PageItem } from "@/lib/schema";

type SlotBox = [x: number, y: number, w: number, h: number, rotation?: number];

export const TEMPLATES = {
  blank: { name: "Blank", slots: [] },
  hero: { name: "1 hero photo", slots: [[0.1, 0.12, 0.8, 0.5]] },
  stacked: {
    name: "2 stacked",
    slots: [
      [0.1, 0.06, 0.8, 0.42],
      [0.1, 0.52, 0.8, 0.42],
    ],
  },
  collage: {
    name: "3 collage",
    slots: [
      [0.06, 0.06, 0.55, 0.36, -3],
      [0.42, 0.32, 0.52, 0.34, 4],
      [0.1, 0.62, 0.5, 0.32, -2],
    ],
  },
  grid: {
    name: "4 grid",
    slots: [
      [0.06, 0.06, 0.42, 0.42],
      [0.52, 0.06, 0.42, 0.42],
      [0.06, 0.52, 0.42, 0.42],
      [0.52, 0.52, 0.42, 0.42],
    ],
  },
} as const satisfies Record<string, { name: string; slots: SlotBox[] }>;

export type TemplateId = keyof typeof TEMPLATES;
export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];

/** Empty photo slots for a new page. */
export function templateItems(id: TemplateId, pageId: string): PageItem[] {
  const t = nowIso();
  return TEMPLATES[id].slots.map(([x, y, w, h, rotation = 0], i) => ({
    id: newId(),
    pageId,
    type: "slot",
    x,
    y,
    w,
    h,
    rotation,
    z: i + 1,
    props: {},
    createdAt: t,
    updatedAt: t,
  }));
}
