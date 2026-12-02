import { afterEach, describe, expect, it, vi } from "vitest";
import { newId } from "@/lib/ids";
import { z } from "zod";

afterEach(() => vi.unstubAllGlobals());

describe("newId", () => {
  it("makes valid v4 UUIDs even without crypto.randomUUID (non-HTTPS)", () => {
    vi.stubGlobal("crypto", {
      getRandomValues: crypto.getRandomValues.bind(crypto),
    });
    const ids = Array.from({ length: 100 }, newId);
    ids.forEach((id) => expect(z.uuidv4().safeParse(id).success).toBe(true));
    expect(new Set(ids).size).toBe(100);
  });
});
