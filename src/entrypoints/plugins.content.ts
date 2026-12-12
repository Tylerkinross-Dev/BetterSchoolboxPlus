import { defineContentScript } from "#imports";
import { onSchoolboxPage } from "@/utils";
import { EXCLUDE_MATCHES } from "@/utils/constants";
import backgrounds from "./plugins/backgrounds";
import changeLogo from "./plugins/changeLogo";
import customStyles from "./plugins/customStyles";
import { listenForPicker } from "./plugins/customStyles/picker";
import collapseSidebar from "./plugins/collapseSidebar";
import homepageSwitcher from "./plugins/homepageSwitcher";
import iframeNewTab from "./plugins/iframeNewTab";
import modernIcons from "./plugins/modernIcons";
import progressBar from "./plugins/progressBar";
import scrollPeriod from "./plugins/scrollPeriod";
import scrollSegments from "./plugins/scrollSegments";
import subheader from "./plugins/subheader";
import tabTitle from "./plugins/tabTitle";
import templates from "./plugins/templates";
import topTabs from "./plugins/topTabs";

export const plugins = [
  templates,
  customStyles,
  topTabs,
  collapseSidebar,
  backgrounds,
  subheader,
  scrollSegments,
  scrollPeriod,
  progressBar,
  modernIcons,
  tabTitle,
  changeLogo,
  iframeNewTab,
  homepageSwitcher,
];

export type PluginInstance = (typeof plugins)[number];

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_start",
  excludeMatches: EXCLUDE_MATCHES,
  async main() {
    const start = () => {
      for (const plugin of plugins) plugin.init();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();

    // popup can kick off the style picker on any schoolbox page
    if (await onSchoolboxPage()) listenForPicker();
  },
});
