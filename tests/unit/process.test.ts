import { describe, expect, it } from "vitest";
import { hasExif, listSegments, stripJpegMetadata } from "@/lib/images/jpeg";
import { fitWithin, isHeicFile } from "@/lib/images/process";

const seg = (marker: number, payload: number[]) => [
  0xff,
  marker,
  (payload.length + 2) >> 8,
  (payload.length + 2) & 0xff,
  ...payload,
];
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

/** EXIF block with an orientation tag and a GPS IFD holding a latitude reference. */
function exifWithGps(): number[] {
  // prettier-ignore
  const tiff = [
    ...ascii("MM"), 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, // big-endian TIFF, IFD0 at 8
    0x00, 0x02, // 2 entries
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, 0x06, 0x00, 0x00, // Orientation = 6
    0x88, 0x25, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x26, // GPS IFD at 38
    0x00, 0x00, 0x00, 0x00, // no next IFD
    0x00, 0x01, // GPS IFD: 1 entry
    0x00, 0x01, 0x00, 0x02, 0x00, 0x00, 0x00, 0x02, ...ascii("N"), 0x00, 0x00, 0x00, // GPSLatitudeRef = "N"
    0x00, 0x00, 0x00, 0x00,
  ];
  return [...ascii("Exif"), 0x00, 0x00, ...tiff];
}

/** A JPEG-shaped byte stream: header segments, then fake entropy-coded data. */
function fakeJpeg(): Uint8Array {
  // prettier-ignore
  return new Uint8Array([
    0xff, 0xd8, // SOI
    ...seg(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xe1, exifWithGps()),
    ...seg(0xe1, ascii("http://ns.adobe.com/xap/1.0/\0<x:xmpmeta/>")),
    ...seg(0xed, ascii("Photoshop 3.0\0")),
    ...seg(0xfe, ascii("shot near home")),
    ...seg(0xdb, new Array(65).fill(1)),
    0xff, 0xda, 0x00, 0x08, 1, 2, 3, 4, 5, 6, // SOS header
    0x12, 0x34, 0xff, 0x00, 0x56, // image data
    0xff, 0xd9, // EOI
  ]);
}

describe("stripJpegMetadata", () => {
  it("removes EXIF (incl. GPS), XMP, IPTC and comments", () => {
    const input = fakeJpeg();
    expect(hasExif(input)).toBe(true);

    const out = stripJpegMetadata(input);
    expect(hasExif(out)).toBe(false);
    expect(listSegments(out).map((s) => s.marker)).toEqual([0xe0, 0xdb]);
    expect(Buffer.from(out).includes("shot near home")).toBe(false);
  });

  it("keeps the image data byte-for-byte", () => {
    const input = fakeJpeg();
    const out = stripJpegMetadata(input);
    const sos = (b: Uint8Array) => b.subarray(b.indexOf(0xda) - 1);
    expect(Array.from(sos(out))).toEqual(Array.from(sos(input)));
  });

  it("returns clean JPEGs unchanged and rejects non-JPEGs", () => {
    const clean = stripJpegMetadata(fakeJpeg());
    expect(stripJpegMetadata(clean)).toBe(clean);
    expect(() => stripJpegMetadata(new Uint8Array([0x89, 0x50]))).toThrow();
  });
});

describe("fitWithin", () => {
  it("scales the longest side down to the limit", () => {
    expect(fitWithin(4032, 3024, 2000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3024, 4032, 400)).toEqual({ width: 300, height: 400 });
  });

  it("never scales up", () => {
    expect(fitWithin(800, 600, 2000)).toEqual({ width: 800, height: 600 });
  });
});

describe("isHeicFile", () => {
  it("detects HEIC by type or extension", () => {
    expect(isHeicFile({ name: "IMG_0001.HEIC", type: "" })).toBe(true);
    expect(isHeicFile({ name: "a", type: "image/heif" })).toBe(true);
    expect(isHeicFile({ name: "a.jpg", type: "image/jpeg" })).toBe(false);
  });
});
