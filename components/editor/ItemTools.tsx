"use client";

import type { Draft } from "immer";
import type { ReactNode } from "react";
import type { LabelProps, PageItem, TapeProps } from "@/lib/schema";
import {
  addLabel,
  addSticker,
  addTape,
  setItemProps,
  type Doc,
} from "@/lib/editor/operations";
import type { EditorState } from "@/lib/store/editorStore";
import { PAGE_ASPECT } from "@/lib/theme/tokens";
import { STICKERS, StickerArt } from "@/components/stickers/stickers";
import { useEditor, useEditorContext } from "./EditorContext";
import { AddPhotosButton } from "./PhotoTools";
import { Popover } from "./Popover";
import { ToolButton } from "./Toolbar";

type ItemOf<T extends PageItem["type"]> = Extract<PageItem, { type: T }>;

/** Fonts loaded in app/fonts.ts. */
const FONTS = ["Caveat", "Patrick Hand", "Fraunces", "Lora", "Special Elite"];
const SIZE_PRESETS = { S: 16, M: 22, L: 30, XL: 40 } as const;
const TAPE_PATTERNS: TapeProps["pattern"][] = [
  "stripes",
  "dots",
  "grid",
  "solid",
];

const control = "min-h-9 rounded-md border bg-white px-2 text-sm";

/**
 * Sliders and colour pickers fire many changes per drag: record them as one
 * undo step, from focus to blur.
 */
function useLiveEdit() {
  const { store } = useEditorContext();
  const s = () => store.getState();
  return {
    begin: () => s().beginGesture(),
    end: () => s().endGesture(),
    apply: (recipe: Parameters<EditorState["commit"]>[0]) =>
      (s().gestureStart ? s().live : s().commit)(recipe),
  };
}

/** Buttons for adding text, stickers and tape (and photos) to the current page. */
export function AddTools({ pageIndex }: { pageIndex: number }) {
  const { store } = useEditorContext();
  const pageSize = useEditor((s) => s.doc.diary.pageSize);
  const accent = useEditor((s) => s.doc.diary.theme.accentColor);

  function add(create: (d: Draft<Doc>, pageId: string) => string) {
    const s = store.getState();
    const page = s.doc.pages[pageIndex];
    if (!page) return undefined;
    let id = "";
    s.commit((d) => {
      id = create(d, page.id);
    });
    s.select(id);
    return id;
  }

  return (
    <>
      <AddPhotosButton pageIndex={pageIndex} />
      <ToolButton
        onClick={() => {
          const id = add(addLabel);
          if (id) store.getState().setEditingId(id);
        }}
      >
        + Add text
      </ToolButton>
      <Popover label="Stickers ▾" panelLabel="Stickers">
        {(close) =>
          STICKERS.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              role="menuitem"
              aria-label={sticker.name}
              onClick={() => {
                add((d, pageId) =>
                  addSticker(d, pageId, sticker.id, PAGE_ASPECT[pageSize]),
                );
                close();
              }}
              className="flex size-12 items-center justify-center rounded p-1.5 hover:bg-stone-100"
            >
              <StickerArt id={sticker.id} color={accent} />
            </button>
          ))
        }
      </Popover>
      <ToolButton onClick={() => add(addTape)}>+ Add tape</ToolButton>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center gap-1.5 text-sm">
      {label}
      {children}
    </label>
  );
}

export function LabelTools({ item }: { item: ItemOf<"label"> }) {
  const { store } = useEditorContext();
  const live = useLiveEdit();
  const p = item.props;
  const set = (patch: Partial<LabelProps>) =>
    store.getState().commit((d) => setItemProps(d, item.id, "label", patch));

  return (
    <>
      <ToolButton onClick={() => store.getState().setEditingId(item.id)}>
        Edit text
      </ToolButton>
      <select
        aria-label="Font"
        className={control}
        value={p.fontFamily}
        onChange={(e) => set({ fontFamily: e.target.value })}
      >
        {FONTS.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>
      <Field label="Size">
        <input
          type="range"
          min={12}
          max={48}
          value={p.fontSize}
          onFocus={live.begin}
          onBlur={live.end}
          onPointerUp={live.end}
          onChange={(e) =>
            live.apply((d) =>
              setItemProps(d, item.id, "label", {
                fontSize: Number(e.target.value),
              }),
            )
          }
          className="w-24"
        />
      </Field>
      {Object.entries(SIZE_PRESETS).map(([name, size]) => (
        <ToolButton
          key={name}
          pressed={p.fontSize === size}
          onClick={() => set({ fontSize: size })}
        >
          {name}
        </ToolButton>
      ))}
      <Field label="Color">
        <input
          type="color"
          value={p.color}
          onFocus={live.begin}
          onBlur={live.end}
          onChange={(e) =>
            live.apply((d) =>
              setItemProps(d, item.id, "label", { color: e.target.value }),
            )
          }
          className="h-9 w-10 cursor-pointer rounded border bg-white"
        />
      </Field>
      {(["left", "center", "right"] as const).map((align) => (
        <ToolButton
          key={align}
          label={`Align ${align}`}
          pressed={p.align === align}
          onClick={() => set({ align })}
        >
          {align === "left" ? "⇤" : align === "center" ? "↔" : "⇥"}
        </ToolButton>
      ))}
      <ToolButton
        label="Bold"
        pressed={p.bold}
        onClick={() => set({ bold: !p.bold })}
      >
        <b>B</b>
      </ToolButton>
      <ToolButton
        label="Italic"
        pressed={p.italic}
        onClick={() => set({ italic: !p.italic })}
      >
        <i>I</i>
      </ToolButton>
      <select
        aria-label="Label background"
        className={control}
        value={p.background}
        onChange={(e) =>
          set({ background: e.target.value as LabelProps["background"] })
        }
      >
        <option value="none">No background</option>
        <option value="paper">Paper strip</option>
        <option value="sticky">Sticky note</option>
      </select>
    </>
  );
}

export function StickerTools({ item }: { item: ItemOf<"sticker"> }) {
  const { store } = useEditorContext();
  const live = useLiveEdit();
  const accent = useEditor((s) => s.doc.diary.theme.accentColor);
  return (
    <>
      <Field label="Color">
        <input
          type="color"
          value={item.props.color ?? accent}
          onFocus={live.begin}
          onBlur={live.end}
          onChange={(e) =>
            live.apply((d) =>
              setItemProps(d, item.id, "sticker", { color: e.target.value }),
            )
          }
          className="h-9 w-10 cursor-pointer rounded border bg-white"
        />
      </Field>
      <ToolButton
        pressed={item.props.color === undefined}
        onClick={() =>
          store.getState().commit((d) => {
            const s = d.items[item.id];
            if (s?.type === "sticker") delete s.props.color;
          })
        }
      >
        Theme color
      </ToolButton>
    </>
  );
}

export function TapeTools({ item }: { item: ItemOf<"tape"> }) {
  const { store } = useEditorContext();
  const live = useLiveEdit();
  return (
    <>
      <select
        aria-label="Tape pattern"
        className={control}
        value={item.props.pattern}
        onChange={(e) =>
          store.getState().commit((d) =>
            setItemProps(d, item.id, "tape", {
              pattern: e.target.value as TapeProps["pattern"],
            }),
          )
        }
      >
        {TAPE_PATTERNS.map((p) => (
          <option key={p} value={p}>
            {p[0]!.toUpperCase() + p.slice(1)}
          </option>
        ))}
      </select>
      <Field label="Color">
        <input
          type="color"
          value={item.props.color}
          onFocus={live.begin}
          onBlur={live.end}
          onChange={(e) =>
            live.apply((d) =>
              setItemProps(d, item.id, "tape", { color: e.target.value }),
            )
          }
          className="h-9 w-10 cursor-pointer rounded border bg-white"
        />
      </Field>
    </>
  );
}
