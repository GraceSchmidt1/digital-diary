import type { CSSProperties } from "react";
import type { ImageMap } from "@/lib/images/types";
import type { Page, PageItem, PageSize, Theme } from "@/lib/schema";
import { PAGE_ASPECT, resolvePaper, themeToCssVars } from "@/lib/theme/tokens";
import {
  LabelItem,
  PhotoItem,
  SlotItem,
  StickerItem,
  TapeItem,
} from "@/components/items/items";

interface PageRendererProps {
  page: Page;
  items: PageItem[];
  theme: Theme;
  pageSize: PageSize;
  images: ImageMap;
  /** An item drawn by the editor instead (lifted photo, label being edited). */
  hiddenItemId?: string | null;
}

/** Draws one page from data. Shared by Edit and Read modes (CLAUDE.md rule 3). */
export function PageRenderer({
  page,
  items,
  theme,
  pageSize,
  images,
  hiddenItemId,
}: PageRendererProps) {
  const paper = resolvePaper(theme, page.background);
  const style = {
    ...themeToCssVars(theme),
    "--paper-color": paper.color,
    aspectRatio: String(PAGE_ASPECT[pageSize]),
    containerType: "inline-size",
    color: "var(--ink-color)",
    fontFamily: "var(--font-body)",
    fontSize: "var(--font-size-base)",
  } as CSSProperties;

  const sorted = [...items].sort((a, b) => a.z - b.z);

  return (
    <div className="relative w-full overflow-hidden shadow-lg" style={style}>
      <div className="paper" data-paper={paper.style} aria-hidden />
      {sorted.map((item) => (
        <div
          key={item.id}
          className="absolute"
          style={{
            left: `${item.x * 100}%`,
            top: `${item.y * 100}%`,
            width: `${item.w * 100}%`,
            height: `${item.h * 100}%`,
            transform: `rotate(${item.rotation}deg)`,
            zIndex: item.z,
            visibility: item.id === hiddenItemId ? "hidden" : undefined,
          }}
        >
          <ItemView item={item} images={images} />
        </div>
      ))}
    </div>
  );
}

function ItemView({ item, images }: { item: PageItem; images: ImageMap }) {
  switch (item.type) {
    case "photo":
      return (
        <PhotoItem props={item.props} src={images[item.props.imageId]?.url} />
      );
    case "label":
      return <LabelItem props={item.props} />;
    case "sticker":
      return <StickerItem props={item.props} />;
    case "tape":
      return <TapeItem props={item.props} />;
    case "slot":
      return <SlotItem />;
  }
}
