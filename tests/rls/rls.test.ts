/**
 * Row Level Security check against the configured Supabase project (`npm run test:rls`).
 * Creates two throwaway users with the secret key, signs in as each with the publishable key,
 * and checks that user B can't read, change or delete anything of user A's. Deletes both users after.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SupabaseRepository } from "@/lib/repository/SupabaseRepository";
import { createSampleDiary } from "@/lib/seed/sampleDiary";
import { newShareToken } from "@/lib/share";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, noSession);
const password = `pw-${crypto.randomUUID()}`;
const userIds: string[] = [];

async function signInNewUser(): Promise<{ db: SupabaseClient; id: string }> {
  const email = `rls-${crypto.randomUUID()}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  userIds.push(data.user.id);
  const db = createClient(url, publishableKey, noSession);
  const signIn = await db.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { db, id: data.user.id };
}

let a: { db: SupabaseClient; id: string };
let b: { db: SupabaseClient; id: string };
let diaryId: string;
let pageId: string;
let itemId: string;
let imageId: string;

beforeAll(async () => {
  if (!url || !publishableKey || !secretKey) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY in .env.local",
    );
  }
  a = await signInNewUser();
  b = await signInNewUser();

  // User A owns a full sample diary, photos included.
  const repoA = new SupabaseRepository(a.db, a.id);
  const diary = await createSampleDiary(repoA);
  diaryId = diary.id;
  const [page] = await repoA.listPages(diaryId);
  pageId = page!.id;
  const items = await repoA.listItems(pageId);
  const photo = items.find((i) => i.type === "photo")!;
  itemId = photo.id;
  imageId = photo.type === "photo" ? photo.props.imageId : "";
}, 60_000);

afterAll(async () => {
  for (const id of userIds) {
    await admin.storage
      .from("photos")
      .list(id)
      .then(async ({ data }) => {
        const paths = (data ?? []).flatMap((f) => [
          `${id}/${f.name}/display.jpg`,
          `${id}/${f.name}/thumb.jpg`,
        ]);
        if (paths.length) await admin.storage.from("photos").remove(paths);
      });
    await admin.auth.admin.deleteUser(id); // rows cascade
  }
}, 60_000);

describe("RLS", () => {
  it("lets the owner read their own rows and photos", async () => {
    const repoA = new SupabaseRepository(a.db, a.id);
    expect(await repoA.getDiary(diaryId)).toBeDefined();
    expect(await repoA.getImageBlob(imageId, "display")).toBeDefined();
  });

  it("hides every row of user A from user B", async () => {
    for (const [table, id] of [
      ["diaries", diaryId],
      ["pages", pageId],
      ["page_items", itemId],
      ["images", imageId],
      ["profiles", a.id],
    ]) {
      const { data, error } = await b.db.from(table!).select().eq("id", id!);
      expect(error, table).toBeNull();
      expect(data, table).toEqual([]);
    }
  });

  it("stops user B from changing or deleting user A's rows", async () => {
    await b.db.from("diaries").update({ title: "hacked" }).eq("id", diaryId);
    await b.db.from("page_items").update({ x: 0.9 }).eq("id", itemId);
    await b.db.from("pages").delete().eq("id", pageId);
    await b.db.from("diaries").delete().eq("id", diaryId);

    const repoA = new SupabaseRepository(a.db, a.id);
    expect((await repoA.getDiary(diaryId))?.title).not.toBe("hacked");
    expect((await repoA.listPages(diaryId)).map((p) => p.id)).toContain(pageId);
    const item = (await repoA.listItems(pageId)).find((i) => i.id === itemId);
    expect(item?.x).not.toBe(0.9);
  });

  it("stops user B from adding pages or items to user A's diary", async () => {
    const page = await b.db
      .from("pages")
      .insert({ diary_id: diaryId, position: 99 });
    expect(page.error).not.toBeNull();
    const item = await b.db.from("page_items").insert({
      page_id: pageId,
      type: "slot",
      x: 0,
      y: 0,
      w: 0.1,
      h: 0.1,
      props: {},
    });
    expect(item.error).not.toBeNull();
  });

  it("stops user B from claiming a diary as user A", async () => {
    const { error } = await b.db.from("diaries").insert({
      owner_id: a.id,
      title: "spoof",
      theme: {},
      page_size: "a5",
      cover: {},
    });
    expect(error).not.toBeNull();
  });

  it("keeps user A's photos private from user B and from anonymous visitors", async () => {
    const path = `${a.id}/${imageId}/display.jpg`;
    const asB = await b.db.storage.from("photos").download(path);
    expect(asB.data).toBeNull();

    const upload = await b.db.storage
      .from("photos")
      .upload(`${a.id}/${crypto.randomUUID()}/display.jpg`, new Blob(["x"]));
    expect(upload.error).not.toBeNull();

    const anon = createClient(url, publishableKey, noSession);
    expect((await anon.storage.from("photos").download(path)).data).toBeNull();
    expect(
      (await anon.from("diaries").select().eq("id", diaryId)).data ?? [],
    ).toEqual([]);
  });
});

describe("share links", () => {
  const anon = () => createClient(url, publishableKey, noSession);
  const shared = async (token: string) =>
    (await anon().rpc("get_shared_diary", { token })).data as {
      diary: Record<string, unknown>;
      pages: unknown[];
      items: unknown[];
      images: { id: string }[];
    } | null;

  it("returns nothing for a diary that isn't shared, or a wrong token", async () => {
    expect(await shared(newShareToken())).toBeNull();
    expect(await shared("")).toBeNull();
  });

  it("returns the diary read-only for its token, and nothing once revoked", async () => {
    const repoA = new SupabaseRepository(a.db, a.id);
    const token = newShareToken();
    await repoA.updateDiary(diaryId, { shareToken: token });

    const data = await shared(token);
    expect(data?.diary.id).toBe(diaryId);
    expect(data?.diary).not.toHaveProperty("owner_id");
    expect(data?.diary).not.toHaveProperty("share_token");
    expect(data?.pages.length).toBeGreaterThan(0);
    expect(data?.items.length).toBeGreaterThan(0);
    expect(data?.images.map((i) => i.id)).toContain(imageId);

    // Sharing doesn't open the tables or the photos themselves.
    const visitor = anon();
    expect(
      (await visitor.from("diaries").select().eq("id", diaryId)).data ?? [],
    ).toEqual([]);
    expect(
      (
        await visitor.storage
          .from("photos")
          .download(`${a.id}/${imageId}/display.jpg`)
      ).data,
    ).toBeNull();

    // Ordinary updates (like autosave) keep the token.
    await repoA.updateDiary(diaryId, { title: "Still shared" });
    expect((await shared(token))?.diary.title).toBe("Still shared");

    await repoA.updateDiary(diaryId, { shareToken: null });
    expect(await shared(token)).toBeNull();
  });
});
