import { describe, expect, it } from "vitest";
import {
  clampBox,
  moveBox,
  resizeBox,
  rotateBox,
  snapBox,
  type Box,
} from "@/lib/editor/geometry";

const page = { width: 400, height: 600 };
const box: Box = { x: 0.25, y: 0.25, w: 0.25, h: 0.2, rotation: 0 };

const corner = (b: Box, rad: number) => {
  // Top-left corner in page px for a box rotated about its center.
  const cx = (b.x + b.w / 2) * page.width;
  const cy = (b.y + b.h / 2) * page.height;
  const hw = (b.w * page.width) / 2;
  const hh = (b.h * page.height) / 2;
  return {
    x: cx - hw * Math.cos(rad) + hh * Math.sin(rad),
    y: cy - hw * Math.sin(rad) - hh * Math.cos(rad),
  };
};

describe("moveBox / clampBox", () => {
  it("converts a px delta to page fractions", () => {
    const moved = moveBox(box, 40, 60, page);
    expect(moved.x).toBeCloseTo(0.35);
    expect(moved.y).toBeCloseTo(0.35);
  });

  it("keeps the box inside the page", () => {
    expect(moveBox(box, -1000, 5000, page)).toMatchObject({ x: 0, y: 0.8 });
    expect(clampBox({ ...box, w: 1.5 })).toMatchObject({ x: 0, w: 1 });
  });
});

describe("resizeBox", () => {
  it("resizes freely when unlocked, keeping the top-left corner", () => {
    const r = resizeBox(box, 40, 30, page, false);
    expect(r.w).toBeCloseTo(0.35);
    expect(r.h).toBeCloseTo(0.25);
    expect(r.x).toBeCloseTo(box.x);
    expect(r.y).toBeCloseTo(box.y);
  });

  it("keeps the aspect ratio when locked", () => {
    const r = resizeBox(box, 50, 0, page, true);
    const before = (box.w * page.width) / (box.h * page.height);
    const after = (r.w * page.width) / (r.h * page.height);
    expect(after).toBeCloseTo(before);
    expect(r.w).toBeGreaterThan(box.w);
  });

  it("never shrinks below the minimum size", () => {
    const r = resizeBox(box, -1000, -1000, page, false);
    expect(r.w * page.width).toBeCloseTo(24);
    expect(r.h * page.height).toBeCloseTo(24);
  });

  it("keeps the top-left corner fixed for a rotated item", () => {
    const rotated = { ...box, rotation: 30 };
    const rad = Math.PI / 6;
    const r = resizeBox(rotated, 20, 20, page, false);
    const a = corner(rotated, rad);
    const b = corner(r, rad);
    expect(b.x).toBeCloseTo(a.x);
    expect(b.y).toBeCloseTo(a.y);
  });
});

describe("rotateBox", () => {
  // Box center is at (150, 210) px.
  it("is 0° with the pointer straight above the center", () => {
    expect(rotateBox(box, { x: 150, y: 0 }, page, false).rotation).toBe(0);
  });

  it("is 90° with the pointer to the right", () => {
    expect(rotateBox(box, { x: 400, y: 210 }, page, false).rotation).toBe(90);
  });

  it("snaps to 15° steps", () => {
    const r = rotateBox(box, { x: 150 + 100, y: 210 - 90 }, page, true);
    expect(r.rotation % 15).toBe(0);
  });
});

describe("snapBox", () => {
  it("snaps the center to the page center and reports a guide", () => {
    const { box: s, guides } = snapBox({ ...box, x: 0.38 }); // center at 0.505
    expect(s.x + s.w / 2).toBeCloseTo(0.5);
    expect(guides.v).toEqual([0.5]);
  });

  it("leaves a box alone when nothing is close", () => {
    const { box: s, guides } = snapBox({ ...box, x: 0.3, y: 0.33 });
    expect(s.x).toBe(0.3);
    expect(guides).toEqual({ v: [], h: [] });
  });
});
