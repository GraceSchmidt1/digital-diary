"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

const DISMISS_KEY = "guest-banner-dismissed";

/** Signed in: the account and a sign-out button. Guest: a dismissible "sign in to save" banner. */
export function AccountBar({
  user,
  loaded,
}: {
  user: User | null;
  loaded: boolean;
}) {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) !== null;
    } catch {
      return false;
    }
  });
  const supabase = getSupabase();

  if (!loaded || !supabase) return null;

  if (user) {
    return (
      <div className="mb-4 flex items-center justify-end gap-3 text-sm text-stone-600">
        <span className="truncate">{user.email}</span>
        <button
          type="button"
          onClick={async () => {
            await supabase.auth.signOut();
            // Full reload so the app drops the cloud repository.
            window.location.replace("/library");
          }}
          className="rounded-full px-3 py-1 hover:bg-stone-200"
        >
          Sign out
        </button>
      </div>
    );
  }

  if (dismissed) return null;
  return (
    <div className="mb-4 flex items-center gap-3 rounded-lg bg-stone-100 px-4 py-2 text-sm text-stone-700">
      <p className="flex-1">
        You&apos;re in guest mode.{" "}
        <Link href="/login" className="font-medium underline">
          Sign in
        </Link>{" "}
        to save to the cloud.
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          setDismissed(true);
          try {
            sessionStorage.setItem(DISMISS_KEY, "1");
          } catch {}
        }}
        className="rounded-full px-2 text-stone-500 hover:bg-stone-200"
      >
        ×
      </button>
    </div>
  );
}
