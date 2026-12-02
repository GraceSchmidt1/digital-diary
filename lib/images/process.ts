import { stripJpegMetadata } from "./jpeg";

export const DISPLAY_MAX = 2000;
export const THUMB_MAX = 400;
export const JPEG_QUALITY = 0.85;

export interface ProcessedImage {
  display: Blob;
  thumb: Blob;
  /** Size of the display image. */
  width: number;
  height: number;
}

export class UnsupportedImageError extends Error {
  constructor(name: string) {
    super(`Couldn't read "${name}". Try a JPEG, PNG, WebP or HEIC photo.`);
    this.name = "UnsupportedImageError";
  }
}

/** Scale (w, h) down so the longest side is at most `max`. Never scales up. */
export function fitWithin(w: number, h: number, max: number) {
  const scale = Math.min(1, max / Math.max(w, h));
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

export function isHeicFile(file: { name: string; type: string }): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

/** Decode with EXIF orientation applied. HEIC falls back to a decoder loaded on demand (Chrome/Firefox). */
async function decode(file: File): Promise<ImageBitmap> {
  const options: ImageBitmapOptions = { imageOrientation: "from-image" };
  try {
    return await createImageBitmap(file, options);
  } catch {
    if (!isHeicFile(file)) throw new UnsupportedImageError(file.name);
  }
  try {
    const { heicTo } = await import("heic-to/next");
    const jpeg = await heicTo({
      blob: file,
      type: "image/jpeg",
      quality: 0.95,
    });
    return await createImageBitmap(jpeg, options);
  } catch {
    throw new UnsupportedImageError(file.name);
  }
}

/** Draw to a canvas and export JPEG. Canvas output carries no EXIF; the strip pass guarantees it. */
async function encode(
  bitmap: ImageBitmap,
  width: number,
  height: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available");
  ctx.fillStyle = "#ffffff"; // JPEG has no transparency
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY),
  );
  if (!blob) throw new Error("Couldn't encode image");
  const clean = stripJpegMetadata(new Uint8Array(await blob.arrayBuffer()));
  return new Blob([clean as Uint8Array<ArrayBuffer>], { type: "image/jpeg" });
}

/** Browser-only: orient, resize to display + thumb sizes, and drop all metadata. */
export async function processImage(file: File): Promise<ProcessedImage> {
  const bitmap = await decode(file);
  try {
    const display = fitWithin(bitmap.width, bitmap.height, DISPLAY_MAX);
    const thumb = fitWithin(bitmap.width, bitmap.height, THUMB_MAX);
    return {
      display: await encode(bitmap, display.width, display.height),
      thumb: await encode(bitmap, thumb.width, thumb.height),
      ...display,
    };
  } finally {
    bitmap.close();
  }
}
