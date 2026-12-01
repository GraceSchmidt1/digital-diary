import type { CSSProperties } from "react";
import type { Diary } from "@/lib/schema";
import { PAGE_ASPECT, themeToCssVars } from "@/lib/theme/tokens";

/** A closed notebook cover, drawn with CSS. */
export function Cover({ diary }: { diary: Diary }) {
  const style = {
    ...themeToCssVars(diary.theme),
    aspectRatio: String(PAGE_ASPECT[diary.pageSize]),
    containerType: "inline-size",
  } as CSSProperties;

  return (
    <div
      className="cover relative w-full rounded-r-md rounded-l-sm shadow-lg"
      data-material={diary.theme.coverMaterial}
      style={style}
    >
      {diary.cover.showTitle && (
        <div className="absolute inset-x-[12%] top-[18%] rounded-sm bg-(--paper-color) px-[6%] py-[5%] text-center text-(--ink-color) shadow-sm">
          <p className="font-(family-name:--font-heading) text-[9cqw] leading-tight">
            {diary.title}
          </p>
          {diary.subtitle && (
            <p className="mt-[3%] font-(family-name:--font-handwriting) text-[7cqw] opacity-80">
              {diary.subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
