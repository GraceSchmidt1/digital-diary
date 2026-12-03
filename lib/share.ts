import type { ImageMap } from "@/lib/images/types";
import type { Diary, Page, PageItem } from "@/lib/schema";

/** A random, unguessable share token: 24 bytes as base64url (32 characters). */
export function newShareToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** Tokens we accept in URLs. Anything else is rejected before touching the database. */
export const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32}$/;

export function shareUrl(origin: string, token: string): string {
  return `${origin}/share/${token}`;
}

/** What /api/share/[token] returns: the diary read-only, with short-lived photo URLs. */
export interface SharedDiary {
  diary: Diary;
  pages: Page[];
  items: PageItem[];
  images: ImageMap;
}

/** How long signed photo URLs on a shared diary stay valid. */
export const SHARE_URL_TTL_SECONDS = 60 * 60;
