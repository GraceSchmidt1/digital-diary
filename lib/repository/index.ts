import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import type { DiaryRepository } from "./DiaryRepository";
import { LocalRepository } from "./LocalRepository";
import { SupabaseRepository } from "./SupabaseRepository";

export interface Session {
  repo: DiaryRepository;
  /** null in guest mode. */
  user: User | null;
}

let guest: LocalRepository | undefined;
let session: Promise<Session> | undefined;
let current: DiaryRepository | undefined;

/** The guest (IndexedDB) repository, whether or not someone is signed in. Browser-only. */
export function getGuestRepository(): LocalRepository {
  return (guest ??= new LocalRepository());
}

/**
 * Resolves who is signed in and picks the repository: Supabase when signed in, IndexedDB otherwise.
 * Resolved once per page load; signing in or out reloads the page. Browser-only.
 */
export function loadSession(): Promise<Session> {
  return (session ??= (async () => {
    const supabase = getSupabase();
    const user = supabase
      ? ((await supabase.auth.getSession()).data.session?.user ?? null)
      : null;
    const repo =
      supabase && user
        ? new SupabaseRepository(supabase, user.id)
        : getGuestRepository();
    current = repo;
    return { repo, user };
  })());
}

/** The active repository. Only valid after `loadSession()` has resolved (pages load through it first). */
export function getRepository(): DiaryRepository {
  if (!current) throw new Error("getRepository() called before loadSession()");
  return current;
}
