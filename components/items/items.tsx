import type { CSSProperties, ReactNode } from "react";
import type {
  LabelProps,
  PhotoProps,
  StickerProps,
  TapeProps,
} from "@/lib/schema";
import { cqw, fontStack } from "@/lib/theme/tokens";
import { cropStyle } from "@/lib/editor/crop";
import { getFrame } from "@/components/frames/registry";
import { getSticker, StickerArt } from "@/components/stickers/stickers";

// Photos

/** The picture side of a photo: frame + cropped image. */
export function PhotoFront({
  props,
  src,
}: {
  props: PhotoProps;
  src?: string;
}) {
  const Frame = getFrame(props.frameId).component;
  return (
    <Frame>
      <div className="h-full w-full overflow-hidden bg-black/10">
        {src && (
          // Blob URLs from IndexedDB can't go through next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={props.altText ?? props.back.note}
            className="h-full w-full"
            style={cropStyle(props.crop)}
            draggable={false}
          />
        )}
      </div>
    </Frame>
  );
}

/**
 * The paper back of a photo. It's its own size container, so text (and the
 * ruled lines, drawn on an inner layer) are sized relative to the card and
 * look the same small on the page or enlarged.
 */
export const BACK_CARD =
  "h-full w-full overflow-hidden rounded-[1px] bg-[#fbf7ee] text-[#3b2f2f] shadow-md [container-type:inline-size]";
export const BACK_LINES: CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(to bottom, transparent 0 calc(9cqw - 1px), rgb(59 47 47 / 0.12) calc(9cqw - 1px) 9cqw)",
  backgroundPosition: "0 4cqw",
};

export function PhotoBack({ props }: { props: PhotoProps }) {
  const { note, date, location } = props.back;
  return (
    <div className={BACK_CARD}>
      <div className="flex h-full flex-col p-[6%]" style={BACK_LINES}>
        <p
          className="flex-1 overflow-hidden whitespace-pre-wrap"
          style={{
            fontFamily: "var(--font-handwriting)",
            fontSize: "7cqw",
            lineHeight: "9cqw",
          }}
        >
          {note}
        </p>
        {(date || location) && (
          <p className="text-right opacity-70" style={{ fontSize: "5cqw" }}>
            {[location, date].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * A two-sided photo that turns over with a 3D Y-axis rotation
 * (a crossfade when reduced motion is on). Shows the back when `props.flipped`.
 */
export function PhotoItem({ props, src }: { props: PhotoProps; src?: string }) {
  return (
    <FlipCard
      front={<PhotoFront props={props} src={src} />}
      back={<PhotoBack props={props} />}
      flipped={props.flipped}
    />
  );
}

export function FlipCard({
  front,
  back,
  flipped,
  style,
}: {
  front: ReactNode;
  back: ReactNode;
  flipped: boolean;
  style?: CSSProperties;
}) {
  const face =
    "absolute inset-0 [backface-visibility:hidden] motion-reduce:transition-opacity motion-reduce:duration-300";
  return (
    <div className="h-full w-full [perspective:1200px]">
      <div
        className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none"
        style={{
          transform: flipped ? "rotateY(180deg)" : undefined,
          ...style,
        }}
      >
        <div
          className={`${face} ${flipped ? "motion-reduce:opacity-0" : ""}`}
          aria-hidden={flipped}
        >
          {front}
        </div>
        <div
          className={`${face} [transform:rotateY(180deg)] ${flipped ? "" : "motion-reduce:opacity-0"}`}
          aria-hidden={!flipped}
        >
          {back}
        </div>
      </div>
    </div>
  );
}

// Labels

const LABEL_BACKGROUNDS: Record<LabelProps["background"], string> = {
  none: "",
  paper: "bg-[#fffdf7] shadow-sm px-[3%] text-[#3b2f2f]",
  sticky: "bg-[#fff3a3] shadow-md p-[6%] text-[#3b2f2f]",
};

/** Classes shared by a label and its inline editor, so they line up exactly. */
export function labelClass(props: LabelProps): string {
  return `h-full w-full overflow-hidden leading-tight whitespace-pre-wrap break-words ${LABEL_BACKGROUNDS[props.background]}`;
}

export function labelStyle(props: LabelProps): CSSProperties {
  return {
    fontFamily: fontStack(props.fontFamily),
    // Scaled by the theme's base text size (spec §5.1).
    fontSize: `calc(${cqw(props.fontSize)} * var(--font-scale, 1))`,
    fontWeight: props.bold ? 700 : 400,
    fontStyle: props.italic ? "italic" : "normal",
    textAlign: props.align,
    color: props.background === "none" ? props.color : undefined,
  };
}

export function LabelItem({ props }: { props: LabelProps }) {
  return (
    <div className={labelClass(props)} style={labelStyle(props)}>
      {props.text}
    </div>
  );
}

// Stickers and tape

export function StickerItem({ props }: { props: StickerProps }) {
  return (
    <StickerArt
      id={props.stickerId}
      color={props.color ?? "var(--accent-color)"}
      label={getSticker(props.stickerId).name}
    />
  );
}

const TAPE_LIGHT = "rgb(255 255 255 / 0.4)";
const TAPE_PATTERNS: Record<TapeProps["pattern"], CSSProperties> = {
  solid: {},
  stripes: {
    backgroundImage: `repeating-linear-gradient(45deg, ${TAPE_LIGHT} 0 0.8cqw, transparent 0.8cqw 1.6cqw)`,
  },
  dots: {
    backgroundImage: `radial-gradient(circle, ${TAPE_LIGHT} 0.35cqw, transparent 0.45cqw)`,
    backgroundSize: "1.6cqw 1.6cqw",
  },
  grid: {
    backgroundImage: `linear-gradient(${TAPE_LIGHT} 1px, transparent 1px), linear-gradient(90deg, ${TAPE_LIGHT} 1px, transparent 1px)`,
    backgroundSize: "1.4cqw 1.4cqw",
  },
};

/** Zig-zag torn ends on the left and right. */
const TORN_ENDS: CSSProperties = {
  maskImage:
    "conic-gradient(from -135deg at left, #0000 90deg, #000 0) left / 51% 0.9cqw repeat-y, conic-gradient(from 45deg at right, #0000 90deg, #000 0) right / 51% 0.9cqw repeat-y",
};

export function TapeItem({ props }: { props: TapeProps }) {
  return (
    <div
      className="h-full w-full opacity-80"
      style={{
        backgroundColor: props.color,
        ...TAPE_PATTERNS[props.pattern],
        ...TORN_ENDS,
      }}
      aria-hidden
    />
  );
}

export function SlotItem() {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-sm border-2 border-dashed border-[color-mix(in_srgb,var(--ink-color)_30%,transparent)] text-[color-mix(in_srgb,var(--ink-color)_45%,transparent)]">
      <span style={{ fontSize: cqw(12) }}>+ Add photo</span>
    </div>
  );
}
