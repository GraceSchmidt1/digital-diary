/** Item geometry. Boxes are fractions of the page; pointer input arrives in px. */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Guides {
  /** Vertical guide lines, as fractions of page width. */
  v: number[];
  /** Horizontal guide lines, as fractions of page height. */
  h: number[];
}

export const NO_GUIDES: Guides = { v: [], h: [] };

/** Smallest item side, in px at the current zoom. */
export const MIN_SIDE_PX = 24;
export const SNAP_THRESHOLD = 0.015;
const SNAP_TARGETS = [0, 0.5, 1];

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const toRad = (deg: number) => (deg * Math.PI) / 180;

export const pickBox = ({ x, y, w, h, rotation }: Box): Box => ({
  x,
  y,
  w,
  h,
  rotation,
});

/** Keep the (unrotated) box inside the page. */
export function clampBox(b: Box): Box {
  const w = clamp(b.w, 0, 1);
  const h = clamp(b.h, 0, 1);
  return { ...b, w, h, x: clamp(b.x, 0, 1 - w), y: clamp(b.y, 0, 1 - h) };
}

export function moveBox(start: Box, dx: number, dy: number, page: Size): Box {
  return clampBox({
    ...start,
    x: start.x + dx / page.width,
    y: start.y + dy / page.height,
  });
}

/**
 * Resize from the bottom-right handle by a pointer delta (px), keeping the
 * top-left corner fixed. Works for rotated items by resizing in the item's own frame.
 */
export function resizeBox(
  start: Box,
  dx: number,
  dy: number,
  page: Size,
  lockAspect: boolean,
): Box {
  const { width: W, height: H } = page;
  const w0 = start.w * W;
  const h0 = start.h * H;
  const cos = Math.cos(toRad(start.rotation));
  const sin = Math.sin(toRad(start.rotation));

  // Pointer delta in the item's rotated frame.
  const lx = dx * cos + dy * sin;
  const ly = -dx * sin + dy * cos;

  let w: number;
  let h: number;
  if (lockAspect) {
    // Project the drag onto the diagonal so shrinking and growing feel symmetric.
    const minScale = MIN_SIDE_PX / Math.min(w0, h0);
    const maxScale = Math.min(W / w0, H / h0);
    const s = clamp(
      1 + (lx * w0 + ly * h0) / (w0 * w0 + h0 * h0),
      minScale,
      maxScale,
    );
    w = w0 * s;
    h = h0 * s;
  } else {
    w = clamp(w0 + lx, MIN_SIDE_PX, W);
    h = clamp(h0 + ly, MIN_SIDE_PX, H);
  }

  // Top-left corner in page px, then the new center from that fixed corner.
  const cx0 = (start.x + start.w / 2) * W;
  const cy0 = (start.y + start.h / 2) * H;
  const tlx = cx0 - (w0 / 2) * cos + (h0 / 2) * sin;
  const tly = cy0 - (w0 / 2) * sin - (h0 / 2) * cos;
  const cx = tlx + (w / 2) * cos - (h / 2) * sin;
  const cy = tly + (w / 2) * sin + (h / 2) * cos;

  return clampBox({
    ...start,
    x: (cx - w / 2) / W,
    y: (cy - h / 2) / H,
    w: w / W,
    h: h / H,
  });
}

/** Rotate so the handle above the item points at the pointer (px, relative to the page). */
export function rotateBox(
  start: Box,
  pointer: { x: number; y: number },
  page: Size,
  snap: boolean,
): Box {
  const cx = (start.x + start.w / 2) * page.width;
  const cy = (start.y + start.h / 2) * page.height;
  let deg = (Math.atan2(pointer.y - cy, pointer.x - cx) * 180) / Math.PI + 90;
  if (snap) deg = Math.round(deg / 15) * 15;
  deg = ((((deg + 180) % 360) + 360) % 360) - 180;
  return { ...start, rotation: Math.round(deg * 10) / 10 };
}

function snapAxis(pos: number, size: number): { pos: number; guide?: number } {
  let best: { d: number; guide: number } | undefined;
  for (const target of SNAP_TARGETS) {
    for (const anchor of [0, size / 2, size]) {
      const d = target - (pos + anchor);
      if (
        Math.abs(d) < SNAP_THRESHOLD &&
        (!best || Math.abs(d) < Math.abs(best.d))
      ) {
        best = { d, guide: target };
      }
    }
  }
  return best ? { pos: pos + best.d, guide: best.guide } : { pos };
}

/** Snap a box's edges or center to the page's edges and center. */
export function snapBox(b: Box): { box: Box; guides: Guides } {
  const sx = snapAxis(b.x, b.w);
  const sy = snapAxis(b.y, b.h);
  return {
    box: clampBox({ ...b, x: sx.pos, y: sy.pos }),
    guides: {
      v: sx.guide === undefined ? [] : [sx.guide],
      h: sy.guide === undefined ? [] : [sy.guide],
    },
  };
}
