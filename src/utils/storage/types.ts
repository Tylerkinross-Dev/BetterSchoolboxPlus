export type BackgroundMessage =
  | { type: "resetSettings" }
  | { type: "updateIcon" }
  | { type: "toTab"; url: string; closeIfFound: boolean }
  // grab an image (eg the school logo) and send it back as a data: url to dodge cross-site rules
  | { type: "fetchImage"; url: string };

// a saved bundle of settings you can switch between
export interface Profile {
  name: string;
  data: Record<string, unknown>;
}

export interface Profiles {
  active: string;
  list: Record<string, Profile>;
}

// global
export interface SettingsV1 {
  global: boolean;
  plugins: boolean;
  themes: boolean;
  snippets: boolean;

  themeFlavour: Flavour;
  themeAccent: Accent;
  themeLogo: "default" | "schooltape" | "schooltape-rainbow" | "schooltape-legacy" | "catppuccin" | "schoolbox";
  themeLogoAsFavicon: boolean;

  userSnippets: Record<string, UserSnippet>;
}

export interface SettingsV2 {
  global: boolean;
  plugins: boolean;
  themes: boolean;
  snippets: boolean;

  themeFlavour: Flavour;
  themeAccent: Accent;

  userSnippets: Record<string, UserSnippet>;
}

export type Flavour = "ash" | "slate" | "charcoal" | "onyx" | "latte" | "frappe" | "macchiato" | "mocha";
export type Accent =
  | "silver"
  | "rosewater"
  | "flamingo"
  | "pink"
  | "mauve"
  | "red"
  | "maroon"
  | "peach"
  | "yellow"
  | "green"
  | "teal"
  | "sky"
  | "sapphire"
  | "blue"
  | "lavender";

export interface SchoolboxUrls {
  urls: string[];
}

export interface UserSnippet {
  author: string;
  name: string;
  description: string;
  url: string;
  toggle: boolean;
}

export type Toggle = { toggle: boolean };

export type Slider = {
  value: number;
  min: number;
  max: number;
};
