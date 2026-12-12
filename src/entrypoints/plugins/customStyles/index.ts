import { ruleCss } from "@/utils/customStyles";
import type { StyleRules } from "@/utils/customStyles";
import { Plugin } from "@/utils/plugin";
import type { StorageState } from "@/utils/storage/state.svelte";

const ID = "customStyles";
export const RULE_ATTR = "data-sbp-rule";

export type Settings = {
  rules: StorageState<StyleRules>;
};

// one <style> per rule so the editor can turn just that one off while you're editing it
function injectRules(rules: StyleRules) {
  removeRules();
  const parent = document.head ?? document.documentElement;
  for (const rule of rules.list) {
    if (!rule.enabled) continue;
    const css = ruleCss(rule);
    if (!css) continue;
    const style = document.createElement("style");
    style.setAttribute(RULE_ATTR, rule.id);
    style.textContent = css;
    parent.appendChild(style);
  }
}

function removeRules() {
  document.querySelectorAll(`style[${RULE_ATTR}]`).forEach((el) => el.remove());
}

export default new Plugin<Settings>(
  {
    id: ID,
    name: "My Styles",
    description: "Styles you made by picking parts of the page.",
  },
  true,
  {
    rules: { list: [] },
  },
  async (settings) => injectRules(await settings.rules.get()),
  removeRules,
  [],
  true,
);
