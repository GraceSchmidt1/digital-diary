import type { CSSProperties } from "react";
import type {
  LabelProps,
  PhotoProps,
  StickerProps,
  TapeProps,
} from "@/lib/schema";
import { cqw, fontStack } from "@/lib/theme/tokens";
import { cropStyle } from "@/lib/editor/crop";
import { getFrame } from "@/components/frames/registry";

// Labels, stickers and tape are minimal until M4.

export function PhotoItem({ props, src }: { props: PhotoProps; src?: string }) {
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

const LABEL_BACKGROUNDS: Record<LabelProps["background"], string> = {
  none: "",
  paper: "bg-[#fffdf7] shadow-sm px-[3%] text-[#3b2f2f]",
  sticky: "bg-[#fff3a3] shadow-md p-[6%] text-[#3b2f2f]",
};

export function LabelItem({ props }: { props: LabelProps }) {
  const style: CSSProperties = {
    fontFamily: fontStack(props.fontFamily),
    fontSize: cqw(props.fontSize),
    fontWeight: props.bold ? 700 : 400,
    fontStyle: props.italic ? "italic" : "normal",
    textAlign: props.align,
    color: props.background === "none" ? props.color : undefined,
  };
  return (
    <div
      className={`h-full w-full overflow-hidden leading-tight whitespace-pre-wrap ${LABEL_BACKGROUNDS[props.background]}`}
      style={style}
    >
      {props.text}
    </div>
  );
}

export function StickerItem({ props }: { props: StickerProps }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-full w-full drop-shadow"
      role="img"
      aria-label={props.stickerId}
    >
      <path
        d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.7 7.3L12 17.8 5.7 21.5l1.7-7.3L2 9.5l7.1-.6z"
        fill={props.color ?? "var(--accent-color)"}
      />
    </svg>
  );
}

const TAPE_PATTERNS: Record<TapeProps["pattern"], string> = {
  solid: "none",
  stripes:
    "repeating-linear-gradient(45deg, rgb(255 255 255 / 0.35) 0 4px, transparent 4px 8px)",
  dots: "radial-gradient(circle, rgb(255 255 255 / 0.5) 1.5px, transparent 2px)",
  grid: "linear-gradient(rgb(255 255 255 / 0.35) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.35) 1px, transparent 1px)",
};

export function TapeItem({ props }: { props: TapeProps }) {
  return (
    <div
      className="h-full w-full opacity-85"
      style={{
        backgroundColor: props.color,
        backgroundImage: TAPE_PATTERNS[props.pattern],
        backgroundSize: props.pattern === "stripes" ? undefined : "8px 8px",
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
