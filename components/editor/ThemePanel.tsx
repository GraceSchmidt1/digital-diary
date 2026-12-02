"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { CoverMaterial, PageSize, PaperStyle, type Theme } from "@/lib/schema";
import {
  applyTheme,
  setCover,
  setDiaryText,
  setPageBackground,
  setPageSize,
  setTheme,
} from "@/lib/editor/operations";
import { matchPreset, PRESET_IDS, PRESETS } from "@/lib/theme/presets";
import {
  FONT_NAMES,
  fontStack,
  PAGE_ASPECT,
  resolvePaper,
  themeToCssVars,
} from "@/lib/theme/tokens";
import { Cover } from "@/components/diary/Cover";
import { useEditor, useEditorContext } from "./EditorContext";
import { useLiveEdit } from "./useLiveEdit";

const PAGE_SIZE_NAMES: Record<PageSize, string> = {
  a5: "A5",
  square: "Square",
  landscape: "Landscape",
  pocket: "Pocket",
};
const TEXT_SIZES = { S: 14, M: 16, L: 20, XL: 24 } as const;
const COLOR_FIELDS = [
  ["coverColor", "Cover"],
  ["paperColor", "Paper"],
  ["inkColor", "Ink"],
  ["accentColor", "Accent"],
] as const;
const FONT_FIELDS = [
  ["fontHeading", "Headings"],
  ["fontBody", "Body"],
  ["fontHandwriting", "Handwriting"],
] as const;

const tile =
  "flex flex-col items-center gap-1 rounded-md p-1.5 text-xs hover:bg-stone-100 aria-pressed:bg-sky-50 aria-pressed:ring-2 aria-pressed:ring-sky-500";
const colorInput = "h-9 w-full cursor-pointer rounded border bg-white";

/**
 * Slide-over for diary-wide settings: a side panel on desktop, a bottom sheet
 * on phones. The notebook stays visible, and every change applies instantly.
 */
export function ThemePanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<"theme" | "cover">("theme");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside
      aria-label="Diary settings"
      className="fixed inset-x-0 bottom-0 z-[25000] flex max-h-[70dvh] flex-col rounded-t-2xl border bg-white shadow-2xl md:inset-x-auto md:top-0 md:right-0 md:bottom-0 md:max-h-none md:w-[360px] md:rounded-none md:border-l"
    >
      <div className="flex items-center gap-2 border-b p-3">
        {(["theme", "cover"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className="rounded-full px-3 py-1 text-sm capitalize aria-pressed:bg-stone-900 aria-pressed:text-white"
          >
            {t}
          </button>
        ))}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="ml-auto rounded-full px-3 py-1 text-sm hover:bg-stone-100"
        >
          ✕
        </button>
      </div>
      <div className="flex flex-col gap-5 overflow-y-auto p-4">
        {tab === "theme" ? <ThemeTab /> : <CoverTab />}
      </div>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** A small swatch of paper, drawn with the same CSS as real pages. */
function PaperSwatch({ theme, style }: { theme: Theme; style?: PaperStyle }) {
  return (
    <div
      className="relative aspect-[3/4] w-full overflow-hidden rounded-sm border shadow-sm"
      style={
        {
          ...themeToCssVars(theme),
          containerType: "inline-size",
        } as CSSProperties
      }
    >
      <div className="paper" data-paper={style ?? theme.paperStyle} />
    </div>
  );
}

function ThemeTab() {
  const { store } = useEditorContext();
  const live = useLiveEdit();
  const theme = useEditor((s) => s.doc.diary.theme);
  const pageSize = useEditor((s) => s.doc.diary.pageSize);
  const page = useEditor((s) => s.doc.pages[s.pageIndex] ?? s.doc.pages[0]);
  const commit = store.getState().commit;
  const preset = matchPreset(theme);
  const paper = page ? resolvePaper(theme, page.background) : undefined;

  return (
    <>
      <Section title="Presets">
        <div className="grid grid-cols-5 gap-1">
          {PRESET_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={preset === id}
              onClick={() => commit((d) => applyTheme(d, PRESETS[id].theme))}
              className={tile}
            >
              <div className="relative w-full">
                <PaperSwatch theme={PRESETS[id].theme} />
                <div
                  className="absolute top-0 left-0 h-full w-1/4 rounded-l-sm"
                  style={{ backgroundColor: PRESETS[id].theme.coverColor }}
                />
              </div>
              <span className="text-center leading-tight">
                {PRESETS[id].name}
              </span>
            </button>
          ))}
        </div>
        {!preset && <p className="text-xs text-stone-500">Custom theme</p>}
      </Section>

      <Section title="Colors">
        <div className="grid grid-cols-4 gap-2">
          {COLOR_FIELDS.map(([key, label]) => (
            <label key={key} className="flex flex-col gap-1 text-xs">
              {label}
              <input
                type="color"
                value={theme[key]}
                onFocus={live.begin}
                onBlur={live.end}
                onChange={(e) =>
                  live.apply((d) => setTheme(d, { [key]: e.target.value }))
                }
                className={colorInput}
              />
            </label>
          ))}
        </div>
      </Section>

      <Section title="Paper">
        <div className="grid grid-cols-6 gap-1">
          {PaperStyle.options.map((style) => (
            <button
              key={style}
              type="button"
              aria-pressed={theme.paperStyle === style}
              onClick={() => commit((d) => setTheme(d, { paperStyle: style }))}
              className={tile}
            >
              <PaperSwatch theme={theme} style={style} />
              <span className="capitalize">{style}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Fonts">
        {FONT_FIELDS.map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <span className="w-24 shrink-0">{label}</span>
            <select
              value={theme[key]}
              onChange={(e) =>
                commit((d) => setTheme(d, { [key]: e.target.value }))
              }
              className="min-h-9 flex-1 rounded-md border bg-white px-2"
              style={{ fontFamily: fontStack(theme[key]) }}
            >
              {FONT_NAMES.map((f) => (
                <option key={f} value={f} style={{ fontFamily: fontStack(f) }}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        ))}
      </Section>

      <Section title="Text size (scales all labels)">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={12}
            max={32}
            value={theme.fontSizeBase}
            aria-label="Base text size"
            onFocus={live.begin}
            onBlur={live.end}
            onPointerUp={live.end}
            onChange={(e) =>
              live.apply((d) =>
                setTheme(d, { fontSizeBase: Number(e.target.value) }),
              )
            }
            className="flex-1"
          />
          <span className="w-10 text-right text-sm tabular-nums">
            {theme.fontSizeBase}px
          </span>
        </div>
        <div className="flex gap-1">
          {Object.entries(TEXT_SIZES).map(([name, size]) => (
            <button
              key={name}
              type="button"
              aria-pressed={theme.fontSizeBase === size}
              onClick={() => commit((d) => setTheme(d, { fontSizeBase: size }))}
              className="min-h-9 flex-1 rounded-md border text-sm aria-pressed:border-sky-500 aria-pressed:bg-sky-50"
            >
              {name}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Page size">
        <div className="grid grid-cols-4 gap-1">
          {PageSize.options.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={pageSize === size}
              onClick={() => commit((d) => setPageSize(d, size))}
              className={tile}
            >
              <div className="flex h-12 items-center justify-center">
                <div
                  className="h-auto max-h-12 w-auto max-w-12 border-2 border-stone-400 bg-stone-50"
                  style={{
                    aspectRatio: String(PAGE_ASPECT[size]),
                    [PAGE_ASPECT[size] >= 1 ? "width" : "height"]: "3rem",
                  }}
                />
              </div>
              {PAGE_SIZE_NAMES[size]}
            </button>
          ))}
        </div>
        <p className="text-xs text-stone-500">
          Items keep their place relative to the page.
        </p>
      </Section>

      {page && paper && (
        <Section title={`This page (page ${page.position + 1})`}>
          <div className="flex items-end gap-2">
            <label className="flex flex-1 flex-col gap-1 text-xs">
              Paper
              <select
                value={paper.style}
                onChange={(e) =>
                  commit((d) =>
                    setPageBackground(d, page.id, {
                      paperStyle: e.target.value as PaperStyle,
                    }),
                  )
                }
                className="min-h-9 rounded-md border bg-white px-2 text-sm capitalize"
              >
                {PaperStyle.options.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex w-16 flex-col gap-1 text-xs">
              Color
              <input
                type="color"
                value={paper.color}
                onFocus={live.begin}
                onBlur={live.end}
                onChange={(e) =>
                  live.apply((d) =>
                    setPageBackground(d, page.id, {
                      paperColor: e.target.value,
                    }),
                  )
                }
                className={colorInput}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={!page.background}
            onClick={() => commit((d) => setPageBackground(d, page.id, null))}
            className="min-h-9 rounded-md border text-sm disabled:opacity-40"
          >
            Use diary paper
          </button>
        </Section>
      )}
    </>
  );
}

function CoverTab() {
  const { store } = useEditorContext();
  const live = useLiveEdit();
  const diary = useEditor((s) => s.doc.diary);
  const commit = store.getState().commit;
  // The title can't be empty, so it's only saved while it has text.
  const [title, setTitle] = useState(diary.title);

  return (
    <>
      <div className="mx-auto w-40">
        <Cover diary={diary} />
      </div>

      <Section title="Title">
        <input
          value={title}
          aria-label="Title"
          onFocus={live.begin}
          onBlur={() => {
            live.end();
            setTitle(store.getState().doc.diary.title);
          }}
          onChange={(e) => {
            setTitle(e.target.value);
            const next = e.target.value.trim();
            if (next) live.apply((d) => setDiaryText(d, { title: next }));
          }}
          className="min-h-9 rounded-md border px-2"
        />
        <input
          value={diary.subtitle}
          aria-label="Subtitle"
          placeholder="Subtitle or dates"
          onFocus={live.begin}
          onBlur={live.end}
          onChange={(e) =>
            live.apply((d) => setDiaryText(d, { subtitle: e.target.value }))
          }
          className="min-h-9 rounded-md border px-2"
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={diary.cover.showTitle}
            onChange={(e) =>
              commit((d) => setCover(d, { showTitle: e.target.checked }))
            }
          />
          Show title on cover
        </label>
      </Section>

      <Section title="Cover color">
        <input
          type="color"
          value={diary.theme.coverColor}
          onFocus={live.begin}
          onBlur={live.end}
          onChange={(e) =>
            live.apply((d) => setTheme(d, { coverColor: e.target.value }))
          }
          className={colorInput}
        />
      </Section>

      <Section title="Material">
        <div className="grid grid-cols-4 gap-1">
          {CoverMaterial.options.map((material) => (
            <button
              key={material}
              type="button"
              aria-pressed={diary.theme.coverMaterial === material}
              onClick={() =>
                commit((d) => setTheme(d, { coverMaterial: material }))
              }
              className={tile}
            >
              <div
                className="cover aspect-square w-full rounded-sm shadow-sm"
                data-material={material}
                style={
                  {
                    "--diary-cover-color": diary.theme.coverColor,
                  } as CSSProperties
                }
              />
              <span className="capitalize">{material}</span>
            </button>
          ))}
        </div>
      </Section>
    </>
  );
}
