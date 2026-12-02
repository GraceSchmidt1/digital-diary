/**
 * Minimal JPEG segment handling, used to guarantee no metadata (EXIF, GPS, XMP,
 * IPTC, comments) is stored. Image data and colour info (JFIF, ICC, Adobe) are kept.
 */

const SOI = 0xd8;
const SOS = 0xda;
const EOI = 0xd9;
/** APP1 (EXIF/XMP), APP13 (IPTC/Photoshop), COM (comments). */
const DROP = new Set([0xe1, 0xed, 0xfe]);

export interface Segment {
  marker: number;
  start: number;
  end: number;
}

export function isJpeg(bytes: Uint8Array): boolean {
  return bytes[0] === 0xff && bytes[1] === SOI;
}

/** Header segments before the image data (stops at SOS). */
export function listSegments(bytes: Uint8Array): Segment[] {
  if (!isJpeg(bytes)) throw new Error("Not a JPEG");
  const segments: Segment[] = [];
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) throw new Error(`Bad JPEG marker at ${i}`);
    const marker = bytes[i + 1]!;
    if (marker === 0xff) {
      i += 1; // fill byte
      continue;
    }
    if (marker === SOS || marker === EOI) break;
    const length = (bytes[i + 2]! << 8) | bytes[i + 3]!;
    segments.push({ marker, start: i, end: i + 2 + length });
    i += 2 + length;
  }
  return segments;
}

/** True if any APP1 segment holds EXIF data (where GPS lives). */
export function hasExif(bytes: Uint8Array): boolean {
  return listSegments(bytes).some(
    (s) =>
      s.marker === 0xe1 &&
      String.fromCharCode(...bytes.subarray(s.start + 4, s.start + 8)) ===
        "Exif",
  );
}

/** Returns a copy of the JPEG without metadata segments. */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  const segments = listSegments(bytes);
  const dropped = segments.filter((s) => DROP.has(s.marker));
  if (dropped.length === 0) return bytes;

  const out = new Uint8Array(
    bytes.length - dropped.reduce((n, s) => n + (s.end - s.start), 0),
  );
  let read = 0;
  let write = 0;
  for (const s of dropped) {
    out.set(bytes.subarray(read, s.start), write);
    write += s.start - read;
    read = s.end;
  }
  out.set(bytes.subarray(read), write);
  return out;
}
