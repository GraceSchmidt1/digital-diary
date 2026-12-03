import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { getGuestRepository, loadSession } from "@/lib/repository";
import { migrateDiaries } from "@/lib/repository/migrate";
import type { Diary } from "@/lib/schema";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";

// Remembers per account that the guest-import offer was answered (import or not now).
const decidedKey = (userId: string) => `guest-import:${userId}`;
function isDecided(userId: string) {
  try {
    return localStorage.getItem(decidedKey(userId)) !== null;
  } catch {
    return false;
  }
}
function markDecided(userId: string) {
  try {
    localStorage.setItem(decidedKey(userId), "1");
  } catch {}
}

type LibraryState = {
  diaries?: Diary[];
  user: User | null;
  /** Guest diaries that could be imported into this account (0 when guest or already answered). */
  pendingImport: number;
};

async function loadLibrary(): Promise<LibraryState> {
  const { repo, user } = await loadSession();
  const pendingImport =
    user && !isDecided(user.id)
      ? (await getGuestRepository().listDiaries()).length
      : 0;
  if (pendingImport === 0) await ensureSampleDiary(repo);
  return { diaries: await repo.listDiaries(), user, pendingImport };
}

/**
 * The diary library. Guests get the sample diary on first visit; so do new accounts,
 * unless they have guest diaries to import instead.
 */
export function useLibrary() {
  const [state, setState] = useState<LibraryState>({
    user: null,
    pendingImport: 0,
  });

  const refresh = useCallback(async () => setState(await loadLibrary()), []);

  useEffect(() => {
    let cancelled = false;
    loadLibrary()
      .then((next) => {
        if (!cancelled) setState(next);
      })
      .catch((error: unknown) => console.error(error));
    return () => {
      cancelled = true;
    };
  }, []);

  const importGuest = useCallback(async () => {
    const { repo, user } = await loadSession();
    if (!user) return;
    await migrateDiaries(getGuestRepository(), repo);
    markDecided(user.id);
    await refresh();
  }, [refresh]);

  const skipImport = useCallback(async () => {
    const { user } = await loadSession();
    if (!user) return;
    markDecided(user.id);
    await refresh();
  }, [refresh]);

  return { ...state, importGuest, skipImport };
}
