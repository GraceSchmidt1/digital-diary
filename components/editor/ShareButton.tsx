"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getRepository, loadSession } from "@/lib/repository";
import { newShareToken, shareUrl } from "@/lib/share";
import { useEditor } from "./EditorContext";
import { Popover } from "./Popover";

/** Create, copy or revoke the diary's read-only share link. Signed-in diaries only. */
export function ShareButton() {
  const diaryId = useEditor((s) => s.doc.diary.id);
  const initialToken = useEditor((s) => s.doc.diary.shareToken);
  const [token, setToken] = useState(initialToken);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    loadSession().then((s) => setSignedIn(s.user !== null));
  }, []);

  async function save(next: string | null) {
    setBusy(true);
    setMessage(null);
    try {
      await getRepository().updateDiary(diaryId, { shareToken: next });
      setToken(next);
      if (!next) setMessage("Link revoked. It no longer works.");
    } catch (error) {
      console.error(error);
      setMessage("Couldn't update the link. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const url = token ? shareUrl(window.location.origin, token) : null;

  return (
    <Popover
      label="Share"
      panelLabel="Share"
      align="right"
      panelClassName="flex w-72 flex-col gap-2 text-sm"
    >
      {() =>
        signedIn === false ? (
          <p>
            <Link href="/login" className="underline">
              Sign in
            </Link>{" "}
            to share a read-only link to this diary.
          </p>
        ) : url ? (
          <>
            <p>Anyone with this link can read this diary:</p>
            <input
              readOnly
              value={url}
              aria-label="Share link"
              onFocus={(e) => e.currentTarget.select()}
              className="rounded border px-2 py-1 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-md border px-2 py-1 hover:bg-stone-100"
                onClick={async () => {
                  await navigator.clipboard.writeText(url);
                  setMessage("Copied.");
                }}
              >
                Copy
              </button>
              <button
                type="button"
                disabled={busy}
                className="flex-1 rounded-md border px-2 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50"
                onClick={() => save(null)}
              >
                Revoke
              </button>
            </div>
            {message && <p role="status">{message}</p>}
          </>
        ) : (
          <>
            <p>Create a read-only link anyone can open.</p>
            <button
              type="button"
              disabled={busy || signedIn === null}
              className="rounded-md bg-stone-900 px-3 py-1.5 text-white hover:bg-stone-700 disabled:opacity-50"
              onClick={() => save(newShareToken())}
            >
              {busy ? "Creating…" : "Create link"}
            </button>
            {message && <p role="status">{message}</p>}
          </>
        )
      }
    </Popover>
  );
}
