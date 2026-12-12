import type { Browser } from "#imports";
import { browser, defineBackground, storage } from "#imports";
import { logger } from "@/utils/logger";
import type { BackgroundMessage } from "@/utils/storage";
import { globalSettings } from "@/utils/storage";

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    if (reason === "install" && import.meta.env.DEV) {
      logger.info("[background] Opening development URLs");
      browser.tabs.create({ url: "https://help.schoolbox.com.au/account/anonymous.php?" });
      browser.tabs.create({ url: browser.runtime.getURL("/popup.html") });
      const schoolbox = {
        url: import.meta.env.WXT_SCHOOLBOX_URL,
        jwt: import.meta.env.WXT_SCHOOLBOX_JWT,
      };
      if (schoolbox.url && schoolbox.jwt) {
        browser.tabs.create({ url: `${schoolbox.url}/api/session?jwt=${schoolbox.jwt}` });
      }
    }
    updateIcon();
  });

  // main switch flipped -> swap the toolbar icon
  globalSettings.watch(updateIcon);

  browser.runtime.onMessage.addListener(async (msg: BackgroundMessage, sender: Browser.runtime.MessageSender) => {
    logger.info("[background] received message", { message: msg, sender });

    if (msg.type === "resetSettings") {
      await resetSettings();
    } else if (msg.type === "updateIcon") {
      updateIcon();
    } else if (msg.type === "fetchImage") {
      return fetchImageAsDataUrl(msg.url);
    } else if (msg.type === "toTab") {
      const toTab = await browser.tabs.query({ url: msg.url });
      if (toTab.length > 0) {
        browser.tabs.update(toTab[0]!.id, { active: true });
        if (msg.closeIfFound && sender.tab?.id && sender.tab.id !== toTab[0]!.id) {
          browser.tabs.remove(sender.tab.id);
        }
      } else if (sender.tab?.id) {
        browser.tabs.update(sender.tab.id, { url: msg.url });
      }
    } else {
      logger.error(`[background] unknown message received: ${msg}`);
    }

    return true; // return success
  });
});

// images only, http(s) only. no sneaky fetching random pages thx
async function fetchImageAsDataUrl(url: string): Promise<string | null> {
  try {
    if (!/^https?:/.test(url)) return null;
    const response = await fetch(url, { credentials: "include" });
    const type = response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    if (!response.ok || !type.startsWith("image/")) return null;

    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > 2_000_000) return null;
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return `data:${type};base64,${btoa(binary)}`;
  } catch (error) {
    logger.warn("[background] couldn't fetch image", url, error);
    return null;
  }
}

async function resetSettings(): Promise<void> {
  logger.info("[background] Clearing local storage");
  await storage.clear("local");
}

let currentIcon: string | null = null;

async function updateIcon() {
  const suffix = (await globalSettings.get()).global === false ? "-disabled" : "";
  // only redo the icon if on/off actually changed (chrome got grumpy otherwise)
  if (suffix === currentIcon) return;

  const path = {
    16: `/icon/16${suffix}.png`,
    32: `/icon/32${suffix}.png`,
    48: `/icon/48${suffix}.png`,
    128: `/icon/128${suffix}.png`,
  };

  try {
    if (import.meta.env.MANIFEST_VERSION === 2) {
      await browser.browserAction.setIcon({ path });
    } else {
      await browser.action.setIcon({ path });
    }
    currentIcon = suffix;
  } catch (error) {
    // happens for a sec while the extension reloads. next change tries again, no biggie
    logger.warn("[background] couldn't set toolbar icon", error);
  }
}
