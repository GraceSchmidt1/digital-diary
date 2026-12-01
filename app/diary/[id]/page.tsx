import { Suspense } from "react";
import { DiaryView } from "@/components/diary/DiaryView";

export default function DiaryPage({ params }: PageProps<"/diary/[id]">) {
  return (
    <Suspense fallback={<p className="p-6 text-stone-500">Loading…</p>}>
      {params.then(({ id }) => (
        <DiaryView id={id} />
      ))}
    </Suspense>
  );
}
