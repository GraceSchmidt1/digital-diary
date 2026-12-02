import type { CSSProperties, ReactNode } from "react";

/**
 * Photo frames, drawn with CSS only. Sizes are percentages of the photo, or
 * `--frame-unit` (1% of the page width by default) for small details like
 * holes and tape, so frames scale with the page.
 */

export interface FrameProps {
  children: ReactNode;
}

const u = (n: number) => `calc(var(--frame-unit, 1cqw) * ${n})`;
const SHADOW = "drop-shadow(0 1px 2px rgb(0 0 0 / 0.3))";
const box = "relative h-full w-full";

export const PADDING = {
  none: "0",
  classic: "4%",
  polaroid: "5% 5% 18%",
  film: "4% 12%",
  stamp: "7%",
  deckled: "6%",
  corners: "0",
  taped: "3%",
  torn: "8%",
  ornate: "6%",
} as const;

/** Mask that cuts circular bites out of every edge (stamps, scalloped edges). */
function biteMask(radius: number, spacing: number): CSSProperties {
  const r = u(radius);
  const s = u(spacing);
  const bite = (at: string) =>
    `radial-gradient(circle at ${at}, #0000 ${r}, #000 calc(${r} + 0.5px))`;
  return {
    maskImage: ["0 0", "100% 0", "0 100%", "100% 100%"].map(bite).join(", "),
    maskSize: `${s} ${s}`,
    maskRepeat: "round",
    maskComposite: "intersect",
  };
}

export function NoneFrame({ children }: FrameProps) {
  return <div className={`${box} shadow-md`}>{children}</div>;
}

export function ClassicFrame({ children }: FrameProps) {
  return (
    <div
      className={`${box} bg-white shadow-md`}
      style={{ padding: PADDING.classic }}
    >
      {children}
    </div>
  );
}

export function PolaroidFrame({ children }: FrameProps) {
  return (
    <div
      className={`${box} bg-[#fdfdf8] shadow-md`}
      style={{ padding: PADDING.polaroid }}
    >
      {children}
    </div>
  );
}

export function FilmFrame({ children }: FrameProps) {
  const holes: CSSProperties = {
    width: "6%",
    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${u(0.5)}, #ece6d6 ${u(0.5)} ${u(1.5)}, transparent ${u(1.5)} ${u(2.2)})`,
  };
  return (
    <div
      className={`${box} bg-[#161616] shadow-md`}
      style={{ padding: PADDING.film }}
    >
      <div className="absolute inset-y-0 left-[3%]" style={holes} />
      <div className="absolute inset-y-0 right-[3%]" style={holes} />
      {children}
    </div>
  );
}

export function StampFrame({ children }: FrameProps) {
  return (
    <div className={box} style={{ filter: SHADOW }}>
      <div
        className="h-full w-full bg-[#fffdf6]"
        style={{ padding: PADDING.stamp, ...biteMask(0.45, 1.6) }}
      >
        {children}
      </div>
    </div>
  );
}

export function DeckledFrame({ children }: FrameProps) {
  return (
    <div className={box} style={{ filter: SHADOW }}>
      <div
        className="h-full w-full bg-[#efe2c4]"
        style={{ padding: PADDING.deckled, ...biteMask(0.55, 1.2) }}
      >
        <div className="h-full w-full sepia-[.35]">{children}</div>
      </div>
    </div>
  );
}

const CORNER = "absolute aspect-square w-[16%] bg-[#2b2b2b]";

export function CornersFrame({ children }: FrameProps) {
  return (
    <div className={box}>
      {children}
      <div
        className={`${CORNER} -top-[2%] -left-[2%]`}
        style={{ clipPath: "polygon(0 0, 100% 0, 0 100%)" }}
      />
      <div
        className={`${CORNER} -top-[2%] -right-[2%]`}
        style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
      />
      <div
        className={`${CORNER} -bottom-[2%] -left-[2%]`}
        style={{ clipPath: "polygon(0 0, 0 100%, 100% 100%)" }}
      />
      <div
        className={`${CORNER} -right-[2%] -bottom-[2%]`}
        style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
      />
    </div>
  );
}

export function TapedFrame({ children }: FrameProps) {
  const tape: CSSProperties = {
    width: "34%",
    height: u(3),
    backgroundColor: "var(--accent-color, #d9822b)",
    backgroundImage:
      "repeating-linear-gradient(45deg, rgb(255 255 255 / 0.3) 0 3px, transparent 3px 6px)",
    opacity: 0.8,
  };
  return (
    <div
      className={`${box} bg-white shadow-md`}
      style={{ padding: PADDING.taped }}
    >
      {children}
      <div
        className="absolute top-[2%] -left-[8%] -rotate-[35deg]"
        style={tape}
      />
      <div
        className="absolute -right-[8%] bottom-[2%] -rotate-[35deg]"
        style={tape}
      />
    </div>
  );
}

const TORN_EDGE =
  "polygon(0% 2%, 6% 0%, 13% 1.5%, 21% 0.3%, 30% 2%, 38% 0.5%, 47% 1.8%, 55% 0%, 64% 1.6%, 72% 0.4%, 81% 2%, 90% 0.6%, 100% 1.5%, 98.5% 9%, 100% 18%, 98.8% 27%, 100% 37%, 98.6% 46%, 100% 56%, 98.7% 65%, 100% 74%, 98.5% 83%, 100% 92%, 99% 100%, 91% 98.4%, 82% 100%, 73% 98.6%, 64% 100%, 55% 98.3%, 46% 100%, 37% 98.7%, 28% 100%, 19% 98.4%, 10% 100%, 0% 98.6%, 1.4% 90%, 0% 81%, 1.2% 72%, 0% 63%, 1.5% 54%, 0% 45%, 1.3% 36%, 0% 27%, 1.6% 18%, 0% 9%)";

export function TornFrame({ children }: FrameProps) {
  return (
    <div className={box} style={{ filter: SHADOW }}>
      <div
        className="h-full w-full bg-[#f6f1e6]"
        style={{ padding: PADDING.torn, clipPath: TORN_EDGE }}
      >
        {children}
      </div>
    </div>
  );
}

export function OrnateFrame({ children }: FrameProps) {
  return (
    <div
      className={`${box} bg-[#fffaf0] shadow-md`}
      style={{
        padding: PADDING.ornate,
        border: `${u(0.8)} double var(--accent-color, #b8860b)`,
      }}
    >
      <div
        className="h-full w-full"
        style={{
          outline: "1px solid var(--accent-color, #b8860b)",
          outlineOffset: u(0.6),
        }}
      >
        {children}
      </div>
    </div>
  );
}
