"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SharedDiary } from "@/lib/share";
import { Reader } from "./Reader";

type State =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error" }
  | { status: "ready"; shared: SharedDiary };

/** The public, read-only view of a shared diary. */
export function SharedReader({ token }: { token: string }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/share/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 404) return setState({ status: "missing" });
        if (!response.ok) return setState({ status: "error" });
        setState({
          status: "ready",
          shared: (await response.json()) as SharedDiary,
        });
      })
      .catch(() => !cancelled && setState({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state.status === "loading") {
    return <p className="p-6 text-stone-500">Loading…</p>;
  }
  if (state.status !== "ready") {
    return (
      <main className="mx-auto max-w-sm p-8 text-center text-stone-600">
        <p>
          {state.status === "missing"
            ? "This link doesn't work. It may have been turned off by its owner."
            : "Something went wrong loading this diary."}
        </p>
        <Link href="/" className="mt-4 inline-block underline">
          About Photo Diary
        </Link>
      </main>
    );
  }

  const { diary, pages, items, images } = state.shared;
  return (
    <Reader
      diary={diary}
      pages={pages}
      items={items}
      images={images}
      header={
        <header className="flex items-baseline gap-3">
          <h1 className="mr-auto font-(family-name:--font-fraunces) text-xl">
            {diary.title}
          </h1>
          <Link href="/" className="text-sm text-stone-500 underline">
            Made with Photo Diary
          </Link>
        </header>
      }
    />
  );
}
