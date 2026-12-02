import type { Theme } from "@/lib/schema";

export const PRESETS = {
  kraft: {
    name: "Kraft Traveler",
    theme: {
      coverColor: "#8b5e3c",
      coverMaterial: "kraft",
      paperColor: "#eadcbf",
      paperStyle: "kraft",
      inkColor: "#3b2f2f",
      accentColor: "#c8553d",
      fontHeading: "Special Elite",
      fontBody: "Lora",
      fontHandwriting: "Caveat",
      fontSizeBase: 16,
    },
  },
  pastel: {
    name: "Pastel Dream",
    theme: {
      coverColor: "#f4b6c2",
      coverMaterial: "linen",
      paperColor: "#fffaf5",
      paperStyle: "dotted",
      inkColor: "#4a4a6a",
      accentColor: "#8fb8de",
      fontHeading: "Fraunces",
      fontBody: "Lora",
      fontHandwriting: "Patrick Hand",
      fontSizeBase: 16,
    },
  },
  midnight: {
    name: "Midnight",
    theme: {
      coverColor: "#1f2a44",
      coverMaterial: "leather",
      paperColor: "#1c2233",
      paperStyle: "grid",
      inkColor: "#e8e6f0",
      accentColor: "#e0b354",
      fontHeading: "Fraunces",
      fontBody: "Lora",
      fontHandwriting: "Caveat",
      fontSizeBase: 16,
    },
  },
  moleskine: {
    name: "Classic Moleskine",
    theme: {
      coverColor: "#222222",
      coverMaterial: "leather",
      paperColor: "#f5efe0",
      paperStyle: "lined",
      inkColor: "#1f1f1f",
      accentColor: "#b23a48",
      fontHeading: "Playfair Display",
      fontBody: "Lora",
      fontHandwriting: "Kalam",
      fontSizeBase: 16,
    },
  },
  beach: {
    name: "Beach Day",
    theme: {
      coverColor: "#5bb5c9",
      coverMaterial: "linen",
      paperColor: "#fffdf5",
      paperStyle: "watercolor",
      inkColor: "#2f4858",
      accentColor: "#f29e4c",
      fontHeading: "Fraunces",
      fontBody: "Inter",
      fontHandwriting: "Patrick Hand",
      fontSizeBase: 16,
    },
  },
} as const satisfies Record<string, { name: string; theme: Theme }>;

export type PresetId = keyof typeof PRESETS;

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

/** Which preset a theme matches exactly, or undefined for a custom theme. */
export function matchPreset(theme: Theme): PresetId | undefined {
  return PRESET_IDS.find((id) =>
    (Object.keys(theme) as (keyof Theme)[]).every(
      (key) => PRESETS[id].theme[key] === theme[key],
    ),
  );
}
