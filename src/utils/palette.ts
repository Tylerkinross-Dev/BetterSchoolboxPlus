import { flavors } from "@catppuccin/palette";
import type { Accent, Flavour } from "./storage/types";

// h: 0-360, s: 0-1, l: 0-1
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export type Palette = Record<string, Hsl>;

export interface FlavourInfo {
  id: Flavour;
  name: string;
  dark: boolean;
}

// order they show up on the colours page
export const flavourList: FlavourInfo[] = [
  { id: "ash", name: "Light Grey", dark: false },
  { id: "slate", name: "Grey", dark: true },
  { id: "charcoal", name: "Charcoal", dark: true },
  { id: "onyx", name: "Black", dark: true },
  { id: "latte", name: "Latte", dark: false },
  { id: "frappe", name: "Frappé", dark: true },
  { id: "macchiato", name: "Macchiato", dark: true },
  { id: "mocha", name: "Mocha", dark: true },
];

export const accentList: Accent[] = [
  "silver",
  "rosewater",
  "flamingo",
  "pink",
  "mauve",
  "red",
  "maroon",
  "peach",
  "yellow",
  "green",
  "teal",
  "sky",
  "sapphire",
  "blue",
  "lavender",
];

const NEUTRALS = [
  "text",
  "subtext1",
  "subtext0",
  "overlay2",
  "overlay1",
  "overlay0",
  "surface2",
  "surface1",
  "surface0",
  "base",
  "mantle",
  "crust",
] as const;

// lightness for each grey, same order as above
const GREYS: Partial<Record<Flavour, number[]>> = {
  ash: [0.13, 0.24, 0.32, 0.42, 0.5, 0.58, 0.68, 0.75, 0.82, 0.94, 0.9, 0.86],
  slate: [0.95, 0.86, 0.78, 0.68, 0.62, 0.55, 0.48, 0.42, 0.36, 0.29, 0.25, 0.21],
  charcoal: [0.93, 0.82, 0.72, 0.62, 0.54, 0.46, 0.37, 0.3, 0.24, 0.16, 0.13, 0.1],
  onyx: [0.92, 0.8, 0.7, 0.58, 0.48, 0.4, 0.28, 0.2, 0.13, 0.05, 0.03, 0.01],
};

export function isDark(flavour: Flavour): boolean {
  return flavourList.find((f) => f.id === flavour)?.dark ?? true;
}

export function getPalette(flavour: Flavour): Palette {
  const dark = isDark(flavour);
  const greys = GREYS[flavour];
  const palette: Palette = {};

  // colourful accents borrowed from catppuccin (latte for light, mocha for dark greys)
  const base = greys ? flavors[dark ? "mocha" : "latte"] : flavors[flavour as keyof typeof flavors];
  for (const [name, { hsl }] of Object.entries(base.colors)) {
    palette[name] = { h: hsl.h, s: hsl.s, l: hsl.l };
  }

  if (greys) {
    NEUTRALS.forEach((name, i) => {
      palette[name] = { h: 0, s: 0, l: greys[i]! };
    });
  }

  // boring grey accent that works on light + dark
  palette.silver = dark ? { h: 0, s: 0, l: 0.75 } : { h: 0, s: 0, l: 0.38 };

  return palette;
}

export function getAccent(flavour: Flavour, accent: Accent): Hsl {
  const palette = getPalette(flavour);
  return palette[accent] ?? palette.silver!;
}

// "h, s%, l%" because that's what the theme stylesheet wants
export const hslParts = ({ h, s, l }: Hsl) => `${h}, ${s * 100}%, ${l * 100}%`;
export const hslCss = (c: Hsl) => `hsl(${hslParts(c)})`;

export function hslToHex({ h, s, l }: Hsl): string {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
