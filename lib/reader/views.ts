/** Something the reader shows in one page slot. */
export type Face = { kind: "cover" } | { kind: "page"; index: number } | null;

/**
 * The reader's sequence of views. Two-up: the closed cover sits on the right,
 * then spreads of pages 1–2, 3–4, … (matching the editor). One-up: cover, then each page.
 */
export function readerViews(pageCount: number, twoUp: boolean): Face[][] {
  const cover: Face = { kind: "cover" };
  const page = (index: number): Face => ({ kind: "page", index });
  if (!twoUp) {
    return [[cover], ...Array.from({ length: pageCount }, (_, i) => [page(i)])];
  }
  const views: Face[][] = [[null, cover]];
  for (let i = 0; i < pageCount; i += 2) {
    views.push([page(i), i + 1 < pageCount ? page(i + 1) : null]);
  }
  return views;
}

export interface Turn {
  /** What stays still underneath the turning leaf. */
  base: Face[];
  /** The leaf's two sides (one-up leaves have no back). */
  front: Face;
  back: Face;
  /** Which slot the leaf covers, and the direction it turns in. */
  side: "left" | "right" | "full";
  dir: 1 | -1;
}

/**
 * Two-up forward: the right page lifts and turns over to the left, revealing the next
 * spread's right page; its back is the next spread's left page. Backward mirrors it.
 * One-up forward: the page turns away over the next one; backward: the previous page turns back in.
 */
export function turnBetween(from: Face[], to: Face[], dir: 1 | -1): Turn {
  if (from.length === 1) {
    return dir === 1
      ? { base: to, front: from[0]!, back: null, side: "full", dir }
      : { base: from, front: to[0]!, back: null, side: "full", dir };
  }
  return dir === 1
    ? {
        base: [from[0]!, to[1]!],
        front: from[1]!,
        back: to[0]!,
        side: "right",
        dir,
      }
    : {
        base: [to[0]!, from[1]!],
        front: from[0]!,
        back: to[1]!,
        side: "left",
        dir,
      };
}

/** Rotation keyframes for a leaf (rotateY, degrees). */
export function leafKeyframes(turn: Turn): Keyframe[] {
  const [from, to] =
    turn.side === "full"
      ? turn.dir === 1
        ? [0, -180]
        : [-180, 0]
      : turn.side === "right"
        ? [0, -180]
        : [0, 180];
  return [
    { transform: `rotateY(${from}deg)` },
    { transform: `rotateY(${to}deg)` },
  ];
}
