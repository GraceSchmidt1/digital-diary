"use client";

import Link from "next/link";
import { useState } from "react";
import { getSupabase, googleSignInEnabled } from "@/lib/supabase/client";

const callbackUrl = () => `${window.location.origin}/auth/callback`;

export default function LoginPage() {
  const supabase = getSupabase();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );

  if (!supabase) {
    return (
      <main className="mx-auto max-w-sm p-8 text-center text-stone-600">
        Cloud sign-in isn&apos;t configured for this build.{" "}
        <Link href="/library" className="underline">
          Continue as a guest
        </Link>
        .
      </main>
    );
  }

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    setStatus("sending");
    const { error } = await supabase!.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callbackUrl() },
    });
    setStatus(error ? "error" : "sent");
    if (error) console.error(error);
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-8">
      <h1 className="text-center font-(family-name:--font-fraunces) text-3xl">
        Sign in
      </h1>

      {status === "sent" ? (
        <p role="status" className="text-center text-stone-700">
          Check your email for a sign-in link.
        </p>
      ) : (
        <form onSubmit={sendLink} className="flex flex-col gap-3">
          <label htmlFor="email" className="text-sm text-stone-600">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-stone-300 px-3 py-2"
          />
          <button
            type="submit"
            disabled={status === "sending"}
            className="rounded-full bg-stone-900 px-6 py-2.5 text-white hover:bg-stone-700 disabled:opacity-50"
          >
            {status === "sending" ? "Sending…" : "Email me a sign-in link"}
          </button>
          {status === "error" && (
            <p role="alert" className="text-sm text-red-700">
              Couldn&apos;t send the link. Please try again in a minute.
            </p>
          )}
        </form>
      )}

      {googleSignInEnabled && (
        <button
          type="button"
          onClick={() =>
            supabase.auth.signInWithOAuth({
              provider: "google",
              options: { redirectTo: callbackUrl() },
            })
          }
          className="rounded-full border border-stone-300 px-6 py-2.5 hover:bg-stone-100"
        >
          Continue with Google
        </button>
      )}

      <Link
        href="/library"
        className="text-center text-sm text-stone-500 underline"
      >
        Continue as a guest
      </Link>
    </main>
  );
}
