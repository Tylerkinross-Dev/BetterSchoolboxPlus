import { defineContentScript } from "#imports";
import { EXCLUDE_MATCHES } from "@/utils/constants";
import hidePfp from "./snippets/hidePfp";
import hidePwaPrompt from "./snippets/hidePwaPrompt";
import pillSearch from "./snippets/pillSearch";
import roundButtons from "./snippets/roundButtons";
import roundedCorners from "./snippets/roundedCorners";
import repaintContent from "./snippets/repaintContent";
import roundPhoto from "./snippets/roundPhoto";
import roundTiles from "./snippets/roundTiles";

export const snippets = [roundedCorners, roundButtons, roundTiles, pillSearch, roundPhoto, repaintContent, hidePwaPrompt, hidePfp];

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_start",
  excludeMatches: EXCLUDE_MATCHES,
  async main() {
    for (const snippet of snippets) {
      snippet.init();
    }
  },
});
