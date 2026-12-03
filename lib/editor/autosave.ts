import type { DiaryRepository } from "@/lib/repository/DiaryRepository";
import type { Diary, Page, PageItem } from "@/lib/schema";
import type { Doc } from "./operations";

export type SaveStatus = "saved" | "saving" | "error";

export interface DocDiff {
  diary?: Diary;
  putPages: Page[];
  deletePageIds: string[];
  putItems: PageItem[];
  deleteItemIds: string[];
}

/** What changed between two docs. Immer keeps unchanged objects identical, so reference checks suffice. */
export function diffDocs(prev: Doc, next: Doc): DocDiff {
  const prevPages = new Map(prev.pages.map((p) => [p.id, p]));
  const nextPageIds = new Set(next.pages.map((p) => p.id));
  return {
    diary: prev.diary === next.diary ? undefined : next.diary,
    putPages: next.pages.filter((p) => prevPages.get(p.id) !== p),
    deletePageIds: prev.pages
      .filter((p) => !nextPageIds.has(p.id))
      .map((p) => p.id),
    putItems: Object.values(next.items).filter((i) => prev.items[i.id] !== i),
    deleteItemIds: Object.keys(prev.items).filter((id) => !(id in next.items)),
  };
}

export async function saveDiff(repo: DiaryRepository, diff: DocDiff) {
  if (diff.diary) {
    // The share token is managed by the share menu, never by the editor doc.
    const {
      id,
      createdAt: _c,
      updatedAt: _u,
      shareToken: _s,
      ...rest
    } = diff.diary;
    await repo.updateDiary(id, rest);
  }
  // Parents before children on insert; children before parents on delete.
  for (const page of diff.putPages) await repo.putPage(page);
  for (const item of diff.putItems) await repo.putItem(item);
  for (const id of diff.deleteItemIds) await repo.deleteItem(id);
  for (const id of diff.deletePageIds) await repo.deletePage(id);
}

/** Debounced saving of the editor doc. Saves run one at a time. */
export class Autosaver {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private saving: Promise<void> | null = null;
  private dirty = false;

  constructor(
    private repo: DiaryRepository,
    private getDoc: () => Doc,
    private lastSaved: Doc,
    private onStatus: (status: SaveStatus) => void,
    private delayMs = 800,
  ) {}

  schedule() {
    this.dirty = true;
    this.onStatus("saving");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), this.delayMs);
  }

  async flush() {
    clearTimeout(this.timer);
    while (this.saving) await this.saving;
    if (!this.dirty) return;
    this.dirty = false;

    const next = this.getDoc();
    this.saving = saveDiff(this.repo, diffDocs(this.lastSaved, next))
      .then(() => {
        this.lastSaved = next;
        if (!this.dirty) this.onStatus("saved");
      })
      .catch((error: unknown) => {
        console.error(error);
        this.dirty = true;
        this.onStatus("error");
      })
      .finally(() => {
        this.saving = null;
      });
    await this.saving;
  }

  dispose() {
    clearTimeout(this.timer);
  }
}
