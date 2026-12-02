import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FRAMES, getFrame } from "@/components/frames/registry";
import { PhotoItem } from "@/components/items/items";
import { DEFAULT_CROP } from "@/lib/editor/crop";
import { PhotoProps } from "@/lib/schema";

const props = (frameId: string): PhotoProps => ({
  imageId: "8f1c2a4e-3b5d-4f6a-9c7e-1d2b3a4c5e6f",
  frameId,
  crop: { x: 0.2, y: 0.8, scale: 2 },
  flipped: false,
  back: { note: "Lake day" },
});

describe("frame registry", () => {
  it("has the 10 frames from the spec, with unique ids", () => {
    expect(FRAMES).toHaveLength(10);
    expect(new Set(FRAMES.map((f) => f.id)).size).toBe(10);
  });

  it("falls back to the clean frame for unknown ids", () => {
    expect(getFrame("nope").id).toBe("none");
  });

  it.each(FRAMES.map((f) => f.id))("%s renders a cropped photo", (frameId) => {
    const html = renderToStaticMarkup(
      <PhotoItem props={props(frameId)} src="blob:photo" />,
    );
    expect(html).toContain('src="blob:photo"');
    expect(html).toContain('alt="Lake day"');
    expect(html).toContain("object-position:20% 80%");
    expect(html).toContain("scale(2)");
  });

  it("renders an empty frame while the image loads", () => {
    const html = renderToStaticMarkup(<PhotoItem props={props("polaroid")} />);
    expect(html).not.toContain("<img");
  });

  it("new photo defaults pass the schema", () => {
    expect(
      PhotoProps.safeParse({ ...props("classic"), crop: DEFAULT_CROP }).success,
    ).toBe(true);
  });
});
