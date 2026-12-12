import { defineContentScript } from "#imports";
import { APP_NAME, AUTHOR_NAME, AUTHOR_URL, EXCLUDE_MATCHES } from "@/utils/constants";
import { logger } from "@/utils/logger";
import { globalSettings, schoolboxUrls } from "@/utils/storage";

const CREDIT_ATTR = "data-stylebox-credit";

// little "Better Schoolbox+ by TylerKinross.Dev" credit at the end of the footer links (shameless plug)
function addCredit(footer: Element) {
  if (footer.querySelector(`[${CREDIT_ATTR}]`)) return;

  // steal the styling from schoolbox's own footer items so it blends in
  const sample = footer.querySelector(":scope > li");
  const li = document.createElement("li");
  if (sample) li.className = sample.className;
  li.setAttribute(CREDIT_ATTR, "");

  const link = document.createElement("a");
  link.href = AUTHOR_URL;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = `${APP_NAME} by ${AUTHOR_NAME}`;
  const sampleLink = sample?.querySelector("a");
  if (sampleLink) link.className = sampleLink.className;

  li.appendChild(link);
  footer.appendChild(li);
}

function removeCredit() {
  document.querySelector(`[${CREDIT_ATTR}]`)?.remove();
}

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_end",
  excludeMatches: EXCLUDE_MATCHES,
  async main() {
    const settings = await globalSettings.get();
    const urls = (await schoolboxUrls.get()).urls;

    logger.info(urls);

    const footer = document.querySelector("#footer > ul");
    const isSchoolbox = !!footer && footer.innerHTML.includes("Schoolbox");

    if (isSchoolbox && settings.global && !urls.includes(window.location.origin)) {
      logger.info(`URL ${window.location.origin} not in storage, adding...`);
      urls.push(window.location.origin);
      await schoolboxUrls.set({ urls });
      // TODO: hot reload
      window.location.reload();
      return;
    }

    if (!footer || !urls.includes(window.location.origin)) return;

    // only show the credit while the extension is on
    if (settings.global) addCredit(footer);
    globalSettings.watch((next) => (next.global ? addCredit(footer) : removeCredit()));
  },
});
