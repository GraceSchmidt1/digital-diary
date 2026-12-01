"use client";

import Link from "next/link";
import { useDiary } from "@/lib/hooks/useDiary";
import { matchPreset, PRESET_IDS, PRESETS } from "@/lib/theme/presets";
import { Spread } from "./Spread";

export function DiaryView({ id }: { id: string }) {
  const { state, setTheme } = useDiary(id);

  if (state.status === "loading") {
    return <p className="p-6 text-stone-500">Loading…</p>;
  }
  if (state.status !== "ready") {
    return (
      <p className="p-6">
        {state.status === "missing"
          ? "This diary doesn't exist."
          : "Something went wrong loading this diary."}{" "}
        <Link href="/library" className="underline">
          Back to library
        </Link>
      </p>
    );
  }

  const { diary, pages, imageUrls } = state;
  const preset = matchPreset(diary.theme);

  return (
    <main className="flex flex-1 flex-col gap-4 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/library" className="text-sm underline">
            ← Library
          </Link>
          <h1 className="font-(family-name:--font-fraunces) text-xl">
            {diary.title}
          </h1>
        </div>
        <label className="flex items-center gap-2 text-sm">
          Theme
          <select
            className="rounded border bg-white px-2 py-1"
            value={preset ?? "custom"}
            onChange={(e) => {
              const id = e.target.value as keyof typeof PRESETS;
              void setTheme(structuredClone(PRESETS[id].theme));
            }}
          >
            {PRESET_IDS.map((id) => (
              <option key={id} value={id}>
                {PRESETS[id].name}
              </option>
            ))}
            {!preset && (
              <option value="custom" disabled>
                Custom
              </option>
            )}
          </select>
        </label>
      </header>
      <Spread
        pages={pages}
        theme={diary.theme}
        pageSize={diary.pageSize}
        imageUrls={imageUrls}
      />
    </main>
  );
}
