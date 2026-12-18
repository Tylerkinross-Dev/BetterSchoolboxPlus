import { defineContentScript } from "#imports";
import { buildColourCss, hasChanged, onSchoolboxPage, sendMessage } from "@/utils";
import { EXCLUDE_MATCHES } from "@/utils/constants";
import { disableMenuFix, enableMenuFix } from "@/utils/menuFix";
import { stopTeacherColours, watchTeacherColours } from "@/utils/teacherColours";
import type { SettingsV2 } from "@/utils/storage";
import { globalSettings } from "@/utils/storage";
import themeCss from "./catppuccin.css?inline";
import sbxTokensCss from "./sbxTokens.css?inline";

// schoolbox 26+ keeps its design tokens (sizes, fonts, colours) in the sonar sheet we hold back,
// so ship them ourselves first or core.css collapses to zero padding everywhere
const BASE_CSS = sbxTokensCss + "\n" + themeCss;

// anti-flicker hack: schoolbox used to flash its normal look before the theme kicked in.
// so we keep a copy of the theme in the site's localStorage (instant, unlike extension storage)
// and slap it on straight away, then check the real settings after. pls work
const CACHE_KEY = "stylebox-theme";
const THEME_ATTR = "data-stylebox-theme";

// schoolbox's newer "sonar" stylesheets fight with the theme so we hold them back while it's on
const isSonarSheet = (node: Node): node is HTMLLinkElement =>
  node instanceof HTMLLinkElement && /sbx-core\.css|skin\.css\.php/.test(node.href);

const heldSheets: HTMLLinkElement[] = [];
let sheetWatcher: MutationObserver | null = null;

function holdSheet(link: HTMLLinkElement) {
  if (heldSheets.includes(link)) return;
  heldSheets.push(link);
  link.remove();
}

// our <style>s have to stay AFTER schoolbox's sheets or theirs win. css is a popularity contest and last one wins
function keepThemeLast() {
  const parent = document.head ?? document.documentElement;
  for (const kind of ["base", "colours"]) {
    const style = document.querySelector<HTMLStyleElement>(`style[${THEME_ATTR}="${kind}"]`);
    if (!style) continue;
    if (style.parentNode !== parent || hasForeignSheetAfter(style)) parent.appendChild(style);
  }
}

const isOurs = (el: Element) => el.hasAttribute(THEME_ATTR) || el.hasAttribute("data-schooltape");
const isSheet = (node: Node): node is HTMLElement =>
  (node instanceof HTMLLinkElement && /stylesheet/i.test(node.rel)) || node instanceof HTMLStyleElement;

function hasForeignSheetAfter(el: Element) {
  for (let next = el.nextElementSibling; next; next = next.nextElementSibling) {
    if (isSheet(next) && !isOurs(next)) return true;
  }
  return false;
}

function onAdded(mutations: MutationRecord[]) {
  let moved = false;
  for (const m of mutations) {
    for (const node of m.addedNodes) {
      if (isSonarSheet(node)) holdSheet(node);
      else if (!moved && isSheet(node) && !isOurs(node)) {
        keepThemeLast();
        moved = true;
      }
    }
  }
}

function blockSonar() {
  document.querySelectorAll("link").forEach((link) => isSonarSheet(link) && holdSheet(link));
  keepThemeLast();
  if (sheetWatcher) return;

  // while loading, watch everything (stylesheets can pop up anywhere)
  sheetWatcher = new MutationObserver(onAdded);
  sheetWatcher.observe(document.documentElement, { childList: true, subtree: true });

  // after load just watch <head> (cheap) in case schoolbox sneaks more in
  const settle = () => {
    document.querySelectorAll("link").forEach((link) => isSonarSheet(link) && holdSheet(link));
    keepThemeLast();
    sheetWatcher?.disconnect();
    sheetWatcher = new MutationObserver(onAdded);
    if (document.head) sheetWatcher.observe(document.head, { childList: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", settle, { once: true });
  else settle();
}

function restoreSonar() {
  sheetWatcher?.disconnect();
  sheetWatcher = null;
  const parent = document.head ?? document.documentElement;
  for (const link of heldSheets) parent.appendChild(link);
  heldSheets.length = 0;
}

function setStyle(kind: "base" | "colours", css: string) {
  let style = document.querySelector<HTMLStyleElement>(`style[${THEME_ATTR}="${kind}"]`);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute(THEME_ATTR, kind);
    (document.head ?? document.documentElement).appendChild(style);
  }
  if (style.textContent !== css) style.textContent = css;
}

function applyTheme(colours: string) {
  setStyle("base", BASE_CSS);
  setStyle("colours", colours);
  blockSonar();
  enableMenuFix();
  watchTeacherColours();
}

function removeTheme() {
  document.querySelectorAll(`style[${THEME_ATTR}]`).forEach((el) => el.remove());
  restoreSonar();
  disableMenuFix();
  stopTeacherColours();
}

function readCache(): string | null {
  try {
    return localStorage.getItem(CACHE_KEY);
  } catch {
    return null;
  }
}

function writeCache(colours: string | null) {
  try {
    if (colours) localStorage.setItem(CACHE_KEY, colours);
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    // storage blocked? whatever, theme just loads a bit later
  }
}

function sync(settings: SettingsV2) {
  if (settings.global && settings.themes) {
    const colours = buildColourCss(settings.themeFlavour, settings.themeAccent);
    applyTheme(colours);
    writeCache(colours);
  } else {
    removeTheme();
    writeCache(null);
  }
}

export default defineContentScript({
  matches: ["<all_urls>"],
  cssInjectionMode: "manual",
  runAt: "document_start",
  excludeMatches: EXCLUDE_MATCHES,
  async main() {
    // 1. instant: copy only exists on schoolbox sites where the theme was on last time
    const cached = readCache();
    if (cached) applyTheme(cached);

    // 2. double check with the real settings
    if (!(await onSchoolboxPage())) {
      if (cached) {
        removeTheme();
        writeCache(null);
      }
      return;
    }

    const settings = await globalSettings.get();
    sync(settings);

    // live updates when you change stuff in the popup
    globalSettings.watch((newValue, oldValue) => {
      if (hasChanged(newValue, oldValue, ["global", "themes", "themeFlavour", "themeAccent"])) sync(newValue);
    });

    if (settings.global) sendMessage({ type: "updateIcon" });
  },
});
