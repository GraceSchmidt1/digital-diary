import type { DiaryRepository } from "./DiaryRepository";
import { LocalRepository } from "./LocalRepository";

let repo: DiaryRepository | undefined;

/** The app's repository. Guest mode only for now; M6 picks Supabase when signed in. Browser-only. */
export function getRepository(): DiaryRepository {
  return (repo ??= new LocalRepository());
}
