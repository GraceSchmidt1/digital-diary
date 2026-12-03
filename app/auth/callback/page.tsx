"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

/** Where sign-in links and Google return to. supabase-js reads the session from the URL on load. */
export default function AuthCallbackPage() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getSupabase()
      ?.auth.getSession()
      .then(({ data }) => {
        // Full reload so the app picks the cloud repository.
        if (data.session) window.location.replace("/library");
        else setFailed(true);
      });
  }, []);

  return (
    <main className="mx-auto max-w-sm p-8 text-center text-stone-600">
      {failed ? (
        <>
          That sign-in link didn&apos;t work or has expired.{" "}
          <Link href="/login" className="underline">
            Try again
          </Link>
          .
        </>
      ) : (
        "Signing you in…"
      )}
    </main>
  );
}
