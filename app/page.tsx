import Link from "next/link";

// Placeholder landing page; the animated hero comes in M8.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="font-(family-name:--font-fraunces) text-4xl">
        Photo Diary
      </h1>
      <p className="max-w-md text-stone-600">
        Turn your phone photos into a scrapbook diary.
      </p>
      <Link
        href="/library"
        className="rounded-full bg-stone-900 px-6 py-3 text-white hover:bg-stone-700"
      >
        Try it now
      </Link>
      <Link href="/login" className="text-sm text-stone-600 underline">
        Sign in
      </Link>
    </main>
  );
}
