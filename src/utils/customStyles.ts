// styles you make with the element picker. one rule per type of thing you picked applied on every schoolbox page with a css selector

export type ShadowLevel = "none" | "soft" | "strong";

export interface StyleValues {
  background?: string;
  color?: string;
  radius?: number;
  borderWidth?: number;
  borderColor?: string;
  shadow?: ShadowLevel;
  fontSize?: number;
  opacity?: number;
  glass?: boolean;
  hidden?: boolean;
}

export interface StyleRule {
  id: string;
  name: string;
  selector: string;
  enabled: boolean;
  styles: StyleValues;
}

export interface StyleRules {
  list: StyleRule[];
}

// colours that follow your theme (saved as css vars so they keep up when you change it)
export const themeColours: { name: string; value: string }[] = [
  { name: "Highlight", value: "hsl(var(--ctp-accent, 140, 45%, 60%))" },
  { name: "Panel", value: "hsl(var(--ctp-surface0, 0, 0%, 24%))" },
  { name: "Background", value: "hsl(var(--ctp-base, 0, 0%, 16%))" },
  { name: "Text", value: "hsl(var(--ctp-text, 0, 0%, 92%))" },
  { name: "Purple", value: "hsl(var(--ctp-mauve, 267, 84%, 81%))" },
  { name: "Clear", value: "transparent" },
];

const SHADOWS: Record<ShadowLevel, string> = {
  none: "none",
  soft: "0 6px 20px rgba(0, 0, 0, .22)",
  strong: "0 14px 40px rgba(0, 0, 0, .45)",
};

const TEXT_TAGS = "p, span, a, h1, h2, h3, h4, h5, h6, li, label, td, th, strong, em, small, div";

export function isValidSelector(selector: string): boolean {
  try {
    document.createDocumentFragment().querySelector(selector);
    return true;
  } catch {
    return false;
  }
}

export function ruleCss(rule: Pick<StyleRule, "selector" | "styles">): string {
  const sel = rule.selector;
  const s = rule.styles;
  if (!sel || !isValidSelector(sel)) return "";
  if (s.hidden) return `${sel} { display: none !important; }`;

  const d: string[] = [];
  if (s.glass) {
    d.push(
      "background: hsla(var(--ctp-surface0, 0, 0%, 24%), .55) !important",
      "backdrop-filter: blur(14px) saturate(1.2)",
    );
  } else if (s.background) {
    d.push(`background: ${s.background} !important`);
  }
  if (s.radius !== undefined) d.push(`border-radius: ${s.radius}px !important`);
  if (s.borderWidth) d.push(`border: ${s.borderWidth}px solid ${s.borderColor ?? "currentColor"} !important`);
  if (s.shadow) d.push(`box-shadow: ${SHADOWS[s.shadow]} !important`);
  if (s.fontSize) d.push(`font-size: ${s.fontSize}px !important`);
  if (s.opacity !== undefined && s.opacity < 100) d.push(`opacity: ${s.opacity / 100} !important`);

  let css = d.length ? `${sel} { ${d.join("; ")}; }` : "";
  if (s.color) {
    // text colour has to reach the text inside too, not just the box
    css += `\n${sel}, :is(${sel}) :is(${TEXT_TAGS}) { color: ${s.color} !important; }`;
  }
  return css;
}

// ---- figuring out a selector for whatever you clicked ----

// classes that are just a temporary state (hover etc), not what the thing actually is
const UNSTABLE = /^(active|selected|open|opened|current|show|shown|hide|hidden|hover|focus|disabled|is-|has-|js-|ng-|sb-|v-enter|v-leave)|\d{4,}|^sbp-/i;

const stableClasses = (el: Element) =>
  Array.from(el.classList)
    .filter((c) => !UNSTABLE.test(c))
    .slice(0, 3);

const stableId = (el: Element) => (el.id && !/\d{3,}/.test(el.id) ? `#${CSS.escape(el.id)}` : null);

function describeParent(el: Element): string | null {
  const id = stableId(el);
  if (id) return id;
  const classes = stableClasses(el);
  return classes.length ? el.tagName.toLowerCase() + classes.map((c) => `.${CSS.escape(c)}`).join("") : null;
}

// everything that looks like this one (same tag + classes)
export function similarSelector(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const classes = stableClasses(el);
  if (classes.length) return tag + classes.map((c) => `.${CSS.escape(c)}`).join("");

  const parent = el.parentElement;
  const parentSel = parent && parent !== document.body ? describeParent(parent) : null;
  return parentSel ? `${parentSel} > ${tag}` : tag;
}

// just this one
export function exactSelector(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node !== document.body && node !== document.documentElement) {
    const id = stableId(node);
    if (id) {
      parts.unshift(id);
      break;
    }
    const tag = node.tagName.toLowerCase();
    const parent: Element | null = node.parentElement;
    const siblings = parent ? Array.from(parent.children).filter((c) => c.tagName === node!.tagName) : [];
    parts.unshift(siblings.length > 1 ? `${tag}:nth-of-type(${siblings.indexOf(node) + 1})` : tag);
    node = parent;
  }
  return parts.join(" > ");
}

const FRIENDLY: Record<string, string> = {
  a: "Link",
  button: "Button",
  img: "Picture",
  li: "List item",
  ul: "List",
  nav: "Menu",
  section: "Panel",
  article: "Panel",
  aside: "Side panel",
  header: "Header",
  footer: "Footer",
  table: "Table",
  td: "Table cell",
  input: "Text box",
  h1: "Heading",
  h2: "Heading",
  h3: "Heading",
  h4: "Heading",
  p: "Text",
  span: "Text",
};

// a short readable name for it, eg Heading "News Headlines"
export function friendlyName(el: Element): string {
  const kind = FRIENDLY[el.tagName.toLowerCase()] ?? "Box";
  const heading = el.querySelector<HTMLElement>("h1, h2, h3, h4");
  // innerText keeps spaces like you see them (textContent glues words together sometimes)
  const raw = (heading ?? (el as HTMLElement)).innerText ?? el.textContent ?? "";
  const text = raw.split("\n").map((t) => t.trim()).filter(Boolean)[0] ?? "";
  return text ? `${kind} “${text.length > 26 ? `${text.slice(0, 24)}…` : text}”` : kind;
}
