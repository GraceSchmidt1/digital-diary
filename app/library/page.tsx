"use client";

import Link from "next/link";
import { useState } from "react";
import { Cover } from "@/components/diary/Cover";
import { AccountBar } from "@/components/auth/AccountBar";
import { useLibrary } from "@/lib/hooks/useLibrary";

export default function LibraryPage() {
  const { diaries, user, pendingImport, importGuest, skipImport } =
    useLibrary();
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState(false);

  async function runImport() {
    setImporting(true);
    setImportError(false);
    try {
      await importGuest();
    } catch (error) {
      console.error(error);
      setImportError(true);
    } finally {
      setImporting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <AccountBar user={user} loaded={diaries !== undefined} />
      <h1 className="mb-6 font-(family-name:--font-fraunces) text-3xl">
        Your diaries
      </h1>

      {pendingImport > 0 && (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm"
        >
          <p className="flex-1">
            {importError
              ? "Import failed. Your guest diaries are still on this device, so you can try again."
              : `You have ${pendingImport} ${pendingImport === 1 ? "diary" : "diaries"} from guest mode. Import ${pendingImport === 1 ? "it" : "them"} into your account?`}
          </p>
          <button
            type="button"
            onClick={runImport}
            disabled={importing}
            className="rounded-full bg-stone-900 px-4 py-1.5 text-white hover:bg-stone-700 disabled:opacity-50"
          >
            {importing ? "Importing…" : "Import"}
          </button>
          <button
            type="button"
            onClick={() => void skipImport()}
            disabled={importing}
            className="rounded-full px-4 py-1.5 text-stone-600 hover:bg-amber-100"
          >
            Not now
          </button>
        </div>
      )}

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
