import {
  Caveat,
  Fraunces,
  Inter,
  Kalam,
  Lora,
  Patrick_Hand,
  Playfair_Display,
  Special_Elite,
} from "next/font/google";

// The curated diary fonts (spec §5.4). Variable names must match FONTS in lib/theme/tokens.ts.
// Browsers only download a font file when text actually uses it.
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });
const patrickHand = Patrick_Hand({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-patrick-hand",
});
const kalam = Kalam({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-kalam",
});
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});
const lora = Lora({ subsets: ["latin"], variable: "--font-lora" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const specialElite = Special_Elite({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-special-elite",
});

export const diaryFontVariables = [
  caveat,
  patrickHand,
  kalam,
  fraunces,
  playfair,
  lora,
  inter,
  specialElite,
]
  .map((font) => font.variable)
  .join(" ");
