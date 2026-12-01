import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalRepository } from "@/lib/repository/LocalRepository";
import { ensureSampleDiary } from "@/lib/seed/sampleDiary";

let repo: LocalRepository;

beforeEach(() => {
  repo = new LocalRepository(`test-${crypto.randomUUID()}`);
});
afterEach(() => repo.destroy());

describe("sample diary", () => {
  it("creates one diary with 4 pages whose photos all resolve", async () => {
    await ensureSampleDiary(repo);
    const [diary, ...rest] = await repo.listDiaries();
    expect(rest).toHaveLength(0);

    const pages = await repo.listPages(diary!.id);
    expect(pages.map((p) => p.position)).toEqual([0, 1, 2, 3]);

    for (const page of pages) {
      for (const item of await repo.listItems(page.id)) {
        if (item.type === "photo") {
          expect(
            await repo.getImageBlob(item.props.imageId, "display"),
          ).toBeDefined();
        }
      }
    }
  });

  it("seeds only once, even when called concurrently", async () => {
    await Promise.all([ensureSampleDiary(repo), ensureSampleDiary(repo)]);
    await ensureSampleDiary(repo);
    expect(await repo.listDiaries()).toHaveLength(1);
  });
});
