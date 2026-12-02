import { describe, expect, it } from "vitest";
import { Theme } from "@/lib/schema";
import { matchPreset, PRESET_IDS, PRESETS } from "@/lib/theme/presets";
import {
  cqw,
  fontStack,
  resolvePaper,
  themeToCssVars,
} from "@/lib/theme/tokens";

describe("presets", () => {
  it.each(PRESET_IDS)("%s is a valid theme", (id) => {
    expect(Theme.safeParse(PRESETS[id].theme).success).toBe(true);
  });

  it("matches a preset exactly, and nothing after a change", () => {
    const theme = structuredClone(PRESETS.pastel.theme);
    expect(matchPreset(theme)).toBe("pastel");
    expect(matchPreset({ ...theme, accentColor: "#000000" })).toBeUndefined();
  });
});

describe("tokens", () => {
  it("converts px at the reference width to cqw", () => {
    expect(cqw(400)).toBe("100cqw");
    expect(cqw(20)).toBe("5cqw");
  });

  it("maps known fonts to next/font variables and quotes unknown ones", () => {
    expect(fontStack("Caveat")).toBe("var(--font-caveat), cursive");
    expect(fontStack("Comic Sans")).toBe('"Comic Sans", serif');
  });

  it("produces every §5.1 CSS variable", () => {
    const vars = themeToCssVars(PRESETS.midnight.theme);
    expect(vars["--paper-color"]).toBe("#1c2233");
    expect(vars["--font-heading"]).toBe("var(--font-fraunces), serif");
    expect(vars["--font-scale"]).toBe("1");
    expect(Object.keys(vars)).toHaveLength(11);
  });

  it("uses a page's override over the diary theme", () => {
    const theme = PRESETS.kraft.theme;
    expect(resolvePaper(theme, null)).toEqual({
      style: "kraft",
      color: "#eadcbf",
    });
    expect(resolvePaper(theme, { paperStyle: "lined" })).toEqual({
      style: "lined",
      color: "#eadcbf",
    });
  });
});
