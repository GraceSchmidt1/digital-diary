import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { ImageMap } from "@/lib/images/types";
import { toDiary, toItem, toPage } from "@/lib/repository/SupabaseRepository";
import {
  SHARE_TOKEN_PATTERN,
  SHARE_URL_TTL_SECONDS,
  type SharedDiary,
} from "@/lib/share";

const Shared = z.object({
  diary: z.record(z.string(), z.unknown()),
  pages: z.array(z.record(z.string(), z.unknown())),
  items: z.array(z.record(z.string(), z.unknown())),
  images: z.array(
    z.object({
      id: z.uuid(),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      display_path: z.string(),
    }),
  ),
});

const noStore = { "Cache-Control": "no-store" };
const notFound = () =>
  Response.json({ error: "not_found" }, { status: 404, headers: noStore });

/**
 * A shared diary, read-only. Looks the token up with `get_shared_diary` and signs
 * short-lived URLs for that diary's photos only. The secret key never leaves the server.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/share/[token]">,
) {
  const { token } = await params;
  if (!SHARE_TOKEN_PATTERN.test(token)) return notFound();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    return Response.json(
      { error: "not_configured" },
      { status: 503, headers: noStore },
    );
  }
  const admin = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.rpc("get_shared_diary", { token });
  if (error) {
    console.error(error);
    return Response.json(
      { error: "failed" },
      { status: 500, headers: noStore },
    );
  }
  if (!data) return notFound();
  const shared = Shared.parse(data);

  const images: ImageMap = {};
  if (shared.images.length > 0) {
    const signed = await admin.storage.from("photos").createSignedUrls(
      shared.images.map((i) => i.display_path),
      SHARE_URL_TTL_SECONDS,
    );
    if (signed.error) throw signed.error;
    shared.images.forEach((image, i) => {
      const signedUrl = signed.data[i]?.signedUrl;
      if (signedUrl) {
        images[image.id] = {
          url: signedUrl,
          width: image.width,
          height: image.height,
        };
      }
    });
  }

  const body: SharedDiary = {
    diary: toDiary({ ...shared.diary, share_token: null }),
    pages: shared.pages.map(toPage),
    items: shared.items.map(toItem),
    images,
  };
  return Response.json(body, { headers: noStore });
}
