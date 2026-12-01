"use client";

import Link from "next/link";
import { Cover } from "@/components/diary/Cover";
import { useDiaries } from "@/lib/hooks/useDiary";

export default function LibraryPage() {
  const diaries = useDiaries();

  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <h1 className="mb-6 font-(family-name:--font-fraunces) text-3xl">
        Your diaries
      </h1>
      {!diaries ? (
        <p className="text-stone-500">Loading…</p>
      ) : (
        <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4">
          {diaries.map((diary) => (
            <li key={diary.id}>
              <Link
                href={`/diary/${diary.id}`}
                className="block transition-transform hover:-translate-y-1"
                aria-label={`Open ${diary.title}`}
              >
                <Cover diary={diary} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
