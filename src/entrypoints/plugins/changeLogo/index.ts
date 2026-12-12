import { hasChanged, injectInlineStyles, sendMessage, uninjectInlineStyles } from "@/utils";
import { logger } from "@/utils/logger";
import { getAccent, hslParts, hslToHex } from "@/utils/palette";
import { Plugin } from "@/utils/plugin";
import type { Toggle } from "@/utils/storage";
import { globalSettings } from "@/utils/storage";
import type { StorageState } from "@/utils/storage/state.svelte";
import type { Unwatch } from "wxt/utils/storage";
import schoolboxMark from "/schoolbox.svg?raw";

const ID = "changeLogo";
const PLUGIN_ID = `plugin-${ID}`;
const TINT_CLASS = "sb-tinted-logo";

export type LogoStyle = "school" | "schoolbox";

export type Settings = {
  style: StorageState<{ value: LogoStyle }>;
  setAsFavicon: StorageState<Toggle>;
};

const MARK_URL = `data:image/svg+xml;utf8,${encodeURIComponent(schoolboxMark.replaceAll("currentColor", "#000"))}`;

let originalFavicon: string | null = null;
let unwatch: Unwatch | null = null;

// the logo gets used as a stencil (css mask) and filled with the highlight colour.
// fill is the live --ctp-accent var so it recolours instantly when you change colours. took way too long to figure out
const styles = (fallbackAccent: string) => `
a.logo > img.${TINT_CLASS} {
  -webkit-mask: var(--sb-logo-mask) center / contain no-repeat;
  mask: var(--sb-logo-mask) center / contain no-repeat;
  background-color: hsl(var(--ctp-accent, ${fallbackAccent}));
  object-position: -99999px 0;
}`;

export default new Plugin<Settings>(
  {
    id: ID,
    name: "Tint Logo",
    description: "Recolours your school's logo (top left and in the sidebar) in your highlight colour.",
  },
  false,
  {
    style: { value: "school" },
    setAsFavicon: { toggle: false },
  },
  async (settings) => {
    await inject(settings);

    // logo follows the colour by itself, this just keeps the fallback + favicon in sync
    unwatch = globalSettings.watch((newValue, oldValue) => {
      if (hasChanged(newValue, oldValue, ["themeFlavour", "themeAccent"])) {
        uninject();
        inject(settings);
      }
    });
  },
  () => {
    uninject();
    unwatch?.();
    unwatch = null;
  },
  [".logo"],
);

async function accentParts() {
  const { themeFlavour, themeAccent } = await globalSettings.get();
  return getAccent(themeFlavour, themeAccent);
}

async function inject(settings: Settings) {
  const accent = await accentParts();
  const style = (await settings.style.get()).value;

  injectInlineStyles(styles(hslParts(accent)), PLUGIN_ID);

  let faviconSource: string | null = null;
  for (const img of document.querySelectorAll<HTMLImageElement>("a.logo > img")) {
    const source = style === "school" ? await usableSchoolLogo(img) : null;
    // school logo won't tint? use the schoolbox mark instead
    const mask = source ?? MARK_URL;
    img.style.setProperty("--sb-logo-mask", `url("${mask.replace(/"/g, "%22")}")`);
    img.classList.add(TINT_CLASS);
    faviconSource ??= mask;
  }

  if ((await settings.setAsFavicon.get()).toggle && faviconSource) {
    const url = await tintedImage(faviconSource, hslToHex(accent));
    if (url) setFavicon(url);
  }
}

function uninject() {
  uninjectInlineStyles(PLUGIN_ID);
  for (const img of document.querySelectorAll<HTMLImageElement>(`img.${TINT_CLASS}`)) {
    img.classList.remove(TINT_CLASS);
    img.style.removeProperty("--sb-logo-mask");
  }
  restoreFavicon();
}

const loaded = (img: HTMLImageElement) =>
  img.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });

// school logos usually live on another site and the browser won't let us use those as a stencil (cors moment).
// so the background script downloads it and we use that copy instead. data: urls work everywhere
const logoCache = new Map<string, string | null>();

async function downloadLogo(src: string): Promise<string | null> {
  if (src.startsWith("data:")) return src;
  if (!logoCache.has(src)) {
    const dataUrl = (await sendMessage({ type: "fetchImage", url: src })) as string | null | undefined;
    logoCache.set(src, typeof dataUrl === "string" ? dataUrl : null);
  }
  return logoCache.get(src) ?? null;
}

// only works if the logo has a see-through background,
// otherwise you just get a very nice green rectangle
async function usableSchoolLogo(img: HTMLImageElement): Promise<string | null> {
  await loaded(img);
  const src = img.currentSrc || img.src;
  if (!src) return null;

  const dataUrl = await downloadLogo(new URL(src, location.href).href);
  if (!dataUrl) {
    logger.info("[tint logo] couldn't download the school logo, using the Schoolbox mark instead");
    return null;
  }

  try {
    const copy = new Image();
    copy.src = dataUrl;
    await copy.decode();

    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(copy, 0, 0, size, size);
    const corners = [
      [0, 0],
      [size - 1, 0],
      [0, size - 1],
      [size - 1, size - 1],
    ];
    const transparent = corners.filter(([x, y]) => ctx.getImageData(x!, y!, 1, 1).data[3]! < 32).length;
    if (transparent < 3) {
      logger.info("[tint logo] school logo has a solid background, using the Schoolbox mark instead");
      return null;
    }
    return dataUrl;
  } catch {
    return null;
  }
}

// paint the logo one colour on a canvas for the tab icon (favicons can't do css)
async function tintedImage(src: string, colour: string): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    await img.decode();
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, size, size);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

function setFavicon(url: string) {
  let favicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!favicon) {
    favicon = document.createElement("link");
    favicon.rel = "icon";
    (document.head ?? document.documentElement).appendChild(favicon);
  }
  originalFavicon ??= favicon.href;
  favicon.href = url;
}

function restoreFavicon() {
  const favicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (favicon && originalFavicon) favicon.href = originalFavicon;
  originalFavicon = null;
}
