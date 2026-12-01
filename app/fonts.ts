import {
  Caveat,
  Fraunces,
  Lora,
  Patrick_Hand,
  Special_Elite,
} from "next/font/google";

// Diary fonts used by the presets. Variable names must match FONT_VARS in lib/theme/tokens.ts.
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });
const patrickHand = Patrick_Hand({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-patrick-hand",
});
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora" });
const specialElite = Special_Elite({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-special-elite",
});

export const diaryFontVariables = [
  caveat,
  patrickHand,
  fraunces,
  lora,
  specialElite,
]
  .map((font) => font.variable)
  .join(" ");
