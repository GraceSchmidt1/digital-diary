import { Suspense } from "react";
import { SharedReader } from "@/components/reader/SharedReader";

export default function SharePage({ params }: PageProps<"/share/[token]">) {
  return (
    <Suspense fallback={<p className="p-6 text-stone-500">Loading…</p>}>
      {params.then(({ token }) => (
        <SharedReader token={token} />
      ))}
    </Suspense>
  );
}
