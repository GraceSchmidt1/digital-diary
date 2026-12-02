import type { CSSProperties } from "react";
import type { PhotoProps } from "@/lib/schema";
import type { Size } from "./geometry";

type Crop = PhotoProps["crop"];

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;
export const DEFAULT_CROP: Crop = { x: 0.5, y: 0.5, scale: 1 };

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/**
 * How a crop is drawn: `object-fit: cover` + `object-position` picks the focus point,
 * then `scale` zooms around that same point. The browser does the cropping.
 */
export function cropStyle(crop: Crop): CSSProperties {
  const origin = `${crop.x * 100}% ${crop.y * 100}%`;
  return {
    objectFit: "cover",
    objectPosition: origin,
    transformOrigin: origin,
    transform: crop.scale === 1 ? undefined : `scale(${crop.scale})`,
  };
}

/** Size of an `object-fit: cover` image inside a frame, before zoom. */
function coverSize(frame: Size, imageAspect: number): Size {
  return imageAspect > frame.width / frame.height
    ? { width: frame.height * imageAspect, height: frame.height }
    : { width: frame.width, height: frame.width / imageAspect };
}

/**
 * Pan by a pointer delta (px) so the image follows the finger.
 * With the styles above, the image's offset is -focus × (scale × coverSize − frameSize),
 * so a px delta maps linearly onto the focus point.
 */
export function panCrop(
  crop: Crop,
  dx: number,
  dy: number,
  frame: Size,
  imageAspect: number,
): Crop {
  const img = coverSize(frame, imageAspect);
  const slackX = crop.scale * img.width - frame.width;
  const slackY = crop.scale * img.height - frame.height;
  return {
    ...crop,
    x: slackX > 0.5 ? clamp(crop.x - dx / slackX, 0, 1) : crop.x,
    y: slackY > 0.5 ? clamp(crop.y - dy / slackY, 0, 1) : crop.y,
  };
}

export function zoomCrop(crop: Crop, scale: number): Crop {
  return { ...crop, scale: clamp(scale, MIN_ZOOM, MAX_ZOOM) };
}
