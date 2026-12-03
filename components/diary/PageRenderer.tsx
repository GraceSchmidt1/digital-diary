import type { CSSProperties } from "react";
import type { ImageMap } from "@/lib/images/types";
import type { Page, PageItem, PageSize, Theme } from "@/lib/schema";
import { PAGE_ASPECT, resolvePaper, themeToCssVars } from "@/lib/theme/tokens";
import {
  LabelItem,
  PhotoFront,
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
  /** Read mode: tapping a photo calls this (to flip it). */
  onPhotoClick?: (id: string) => void;
  /** Export: photos drawn flat, picture side only (no 3D, which image export can't render), and no empty slots. */
  flat?: boolean;
}

/** Draws one page from data. Shared by Edit and Read modes (CLAUDE.md rule 3). */
export function PageRenderer({
  page,
  items,
  theme,
  pageSize,
  images,
  hiddenItemId,
  onPhotoClick,
  flat,
}: PageRendererProps) {
  const paper = resolvePaper(theme, page.background);
  const style = {
    ...themeToCssVars(theme),
    "--paper-color": paper.color,
    aspectRatio: String(PAGE_ASPECT[pageSize]),
    containerType: "inline-size",
    // Keeps item z-indexes inside this page, so pages stack (and turn) as one sheet.
    isolation: "isolate",
    color: "var(--ink-color)",
    fontFamily: "var(--font-body)",
    fontSize: "var(--font-size-base)",
  } as CSSProperties;

  // Empty slots are editing hints; exports leave them out.
  const sorted = items
    .filter((item) => !(flat && item.type === "slot"))
    .sort((a, b) => a.z - b.z);

  return (
    <div className="relative w-full overflow-hidden shadow-lg" style={style}>
      <div className="paper" data-paper={paper.style} aria-hidden />
      {sorted.map((item) => {
        const clickable = onPhotoClick && item.type === "photo";
        return (
          <div
            key={item.id}
            className={`absolute ${clickable ? "cursor-pointer" : ""}`}
            {...(clickable && {
              role: "button",
              tabIndex: 0,
              "aria-label": item.props.flipped
                ? "Turn photo face up"
                : "Turn photo over",
              onClick: () => onPhotoClick(item.id),
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onPhotoClick(item.id);
                }
              },
            })}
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
            <ItemView item={item} images={images} flat={flat} />
          </div>
        );
      })}
    </div>
  );
}

function ItemView({
  item,
  images,
  flat,
}: {
  item: PageItem;
  images: ImageMap;
  flat?: boolean;
}) {
  switch (item.type) {
    case "photo":
      return flat ? (
        <PhotoFront props={item.props} src={images[item.props.imageId]?.url} />
      ) : (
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
