import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { FRAMES } from "@/components/frames/registry";
import { PhotoItem } from "@/components/items/items";
import { DEFAULT_CROP } from "@/lib/editor/crop";
import { placeholderSvg } from "@/lib/seed/placeholder";
import { PRESETS } from "@/lib/theme/presets";
import { themeToCssVars } from "@/lib/theme/tokens";

/** Dev-only gallery: every frame at three page widths, for checking that frames scale. */

const PAGE_WIDTHS = [160, 320, 640];
const PHOTO_SHARE = 0.5; // photo is half the page width

const src = `data:image/svg+xml;utf8,${encodeURIComponent(
  placeholderSvg({
    label: "Sample",
    sky: "#7fb7d9",
    ground: "#2f6f5e",
    sun: "#fffbe0",
  }),
)}`;

export default function FramesGallery() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main
      className="flex flex-col gap-8 p-6"
      style={themeToCssVars(PRESETS.kraft.theme) as CSSProperties}
    >
      <h1 className="text-2xl">
        Frames at {PAGE_WIDTHS.join(" / ")}px page widths
      </h1>
      {FRAMES.map((frame) => (
        <section key={frame.id} className="flex flex-col gap-2">
          <h2 className="font-medium">
            {frame.name}{" "}
            <code className="text-xs text-stone-500">{frame.id}</code>
          </h2>
          <div className="flex flex-wrap items-end gap-10">
            {PAGE_WIDTHS.map((page) => {
              const width = page * PHOTO_SHARE;
              const style = {
                "--frame-unit": `${page / 100}px`,
                width,
                height: width * 0.75,
              } as CSSProperties;
              return (
                <div key={page} style={style}>
                  <PhotoItem
                    props={{
                      imageId: "sample",
                      frameId: frame.id,
                      crop: DEFAULT_CROP,
                      flipped: false,
                      back: { note: "" },
                      altText: "Sample landscape",
                    }}
                    src={src}
                  />
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
