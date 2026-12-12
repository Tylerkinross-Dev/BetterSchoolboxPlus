import { browser } from "#imports";
import { APP_NAME } from "@/utils/constants";
import type { ShadowLevel, StyleRule, StyleValues } from "@/utils/customStyles";
import { exactSelector, friendlyName, isValidSelector, ruleCss, similarSelector, themeColours } from "@/utils/customStyles";
import customStyles, { RULE_ATTR } from ".";

// popup tells us to either start picking or reopen the editor for a saved style
export type PickerMessage = { type: "pickElement" } | { type: "editStyle"; id: string };

const HOST_ID = "sbp-picker-host";
const PREVIEW_ATTR = "data-sbp-preview";

let host: HTMLElement | null = null;
let root: ShadowRoot | null = null;
let stopPicking: (() => void) | null = null;

export function listenForPicker() {
  browser.runtime.onMessage.addListener((msg: PickerMessage) => {
    if (msg?.type === "pickElement") {
      startPicking();
      return Promise.resolve(true);
    }
    if (msg?.type === "editStyle") {
      editSaved(msg.id);
      return Promise.resolve(true);
    }
    return undefined;
  });
}

// ---------- overlay stuff (lives in a shadow dom so schoolbox css can't mess with it) ----------

const UI_CSS = `
:host { all: initial; }
* { box-sizing: border-box; font-family: -apple-system, "Segoe UI", system-ui, sans-serif; }
.box { position: fixed; pointer-events: none; z-index: 2147483646; border: 2px solid #a6e3a1;
  background: rgba(166, 227, 161, .14); border-radius: 6px; transition: all .08s ease-out; }
.box.match { border: 1.5px dashed rgba(166, 227, 161, .8); background: rgba(166, 227, 161, .06); transition: none; }
.tag { position: fixed; z-index: 2147483647; pointer-events: none; background: #1b1b1b; color: #a6e3a1;
  font-size: 12px; padding: 3px 8px; border-radius: 6px; white-space: nowrap; }
.hint { position: fixed; top: 14px; left: 50%; transform: translateX(-50%); z-index: 2147483647;
  background: #1b1b1b; color: #eee; font-size: 14px; padding: 10px 16px; border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,.4); display: flex; gap: 14px; align-items: center; white-space: nowrap; }
.hint b { color: #a6e3a1; }
.hint kbd { background: #333; border-radius: 5px; padding: 1px 6px; font-size: 12px; }
.panel { position: fixed; top: 16px; right: 16px; bottom: 16px; width: 320px; z-index: 2147483647;
  background: #1b1b1b; color: #eee; border-radius: 18px; box-shadow: 0 20px 60px rgba(0,0,0,.5);
  display: flex; flex-direction: column; overflow: hidden; border: 1px solid #333; }
.panel header { padding: 16px 18px 10px; }
.panel h2 { font-size: 17px; margin: 0 0 8px; color: #fff; }
.panel .body { flex: 1; overflow-y: auto; padding: 4px 18px 12px; }
.panel footer { display: flex; gap: 8px; padding: 12px 18px 16px; border-top: 1px solid #2c2c2c; }
input[type=text] { width: 100%; background: #2a2a2a; color: #fff; border: 1px solid #3a3a3a; border-radius: 8px;
  padding: 7px 9px; font-size: 13px; }
.scope { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.scope label { display: flex; gap: 8px; align-items: center; font-size: 13px; background: #242424;
  padding: 8px 10px; border-radius: 10px; cursor: pointer; }
.scope label.on { outline: 1.5px solid #a6e3a1; background: #263226; }
.scope small { color: #999; }
.row { margin-top: 14px; }
.row > .label { display: flex; justify-content: space-between; align-items: center; font-size: 13px;
  color: #ccc; margin-bottom: 6px; }
.reset { background: none; border: none; color: #888; cursor: pointer; font-size: 12px; }
.reset:hover { color: #fff; }
.swatches { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
.sw { width: 26px; height: 26px; border-radius: 99px; border: 2px solid #444; cursor: pointer; padding: 0; }
.sw.on { border-color: #fff; box-shadow: 0 0 0 2px #a6e3a1; }
.sw.clear { background: repeating-conic-gradient(#555 0 25%, #333 0 50%) 0 0 / 10px 10px; }
input[type=color] { width: 30px; height: 28px; border: none; background: none; padding: 0; cursor: pointer; }
input[type=range] { width: 100%; accent-color: #a6e3a1; }
.seg { display: flex; background: #242424; border-radius: 10px; padding: 3px; gap: 3px; }
.seg button { flex: 1; background: none; border: none; color: #bbb; padding: 6px; border-radius: 8px; cursor: pointer; font-size: 12px; }
.seg button.on { background: #3a4a3a; color: #fff; }
.check { display: flex; gap: 8px; align-items: center; font-size: 13px; margin-top: 12px; cursor: pointer; }
.btn { flex: 1; border: none; border-radius: 10px; padding: 9px; font-size: 14px; font-weight: 600; cursor: pointer; }
.btn.primary { background: #a6e3a1; color: #111; }
.btn.ghost { background: #2c2c2c; color: #ddd; }
.btn.danger { background: #3a2323; color: #f38ba8; flex: 0 0 auto; padding: 9px 12px; }
.note { font-size: 12px; color: #999; margin-top: 6px; line-height: 1.4; }
.warn { color: #f9e2af; }
`;

function ensureLayer(): ShadowRoot {
  if (root && host?.isConnected) return root;
  host = document.createElement("div");
  host.id = HOST_ID;
  document.documentElement.appendChild(host);
  root = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = UI_CSS;
  root.appendChild(style);
  return root;
}

function closeLayer() {
  stopPicking?.();
  stopPicking = null;
  host?.remove();
  host = null;
  root = null;
  document.querySelectorAll(`style[${PREVIEW_ATTR}]`).forEach((el) => el.remove());
  document.querySelectorAll<HTMLStyleElement>(`style[${RULE_ATTR}]`).forEach((el) => {
    if (el.sheet) el.sheet.disabled = false;
  });
}

const isOurs = (el: Element | null) => !!el && (el === host || host?.contains(el));

function placeBox(box: HTMLElement, el: Element) {
  const r = el.getBoundingClientRect();
  Object.assign(box.style, {
    left: `${r.left - 2}px`,
    top: `${r.top - 2}px`,
    width: `${r.width + 4}px`,
    height: `${r.height + 4}px`,
  });
}

// ---------- step 1: pick a thing ----------

function startPicking() {
  closeLayer();
  const layer = ensureLayer();

  const hint = document.createElement("div");
  hint.className = "hint";
  hint.innerHTML = `<span><b>${APP_NAME}</b> Click anything on the page to style it</span>
    <span><kbd>↑</kbd> bigger area · <kbd>↓</kbd> smaller · <kbd>Esc</kbd> cancel</span>`;
  const box = document.createElement("div");
  box.className = "box";
  const tag = document.createElement("div");
  tag.className = "tag";
  layer.append(hint, box, tag);

  let current: Element | null = null;
  const history: Element[] = [];

  const show = (el: Element | null) => {
    current = el;
    if (!el) return;
    placeBox(box, el);
    const r = el.getBoundingClientRect();
    tag.textContent = friendlyName(el);
    tag.style.left = `${Math.max(4, r.left)}px`;
    tag.style.top = `${r.top > 28 ? r.top - 26 : r.bottom + 6}px`;
  };

  const onMove = (e: MouseEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || isOurs(el) || el === current) return;
    history.length = 0;
    show(el);
  };
  const block = (e: Event) => {
    if (isOurs(e.target as Element)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  };
  const onClick = (e: MouseEvent) => {
    if (isOurs(e.target as Element)) return;
    block(e);
    if (current) choose(current);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      block(e);
      closeLayer();
    } else if (e.key === "ArrowUp" && current?.parentElement && current.parentElement !== document.body) {
      block(e);
      history.push(current);
      show(current.parentElement);
    } else if (e.key === "ArrowDown" && history.length) {
      block(e);
      show(history.pop()!);
    } else if (e.key === "Enter" && current) {
      block(e);
      choose(current);
    }
  };
  const onScroll = () => current && show(current);

  const opts = { capture: true };
  document.addEventListener("mousemove", onMove, opts);
  document.addEventListener("click", onClick, opts);
  document.addEventListener("mousedown", block, opts);
  document.addEventListener("mouseup", block, opts);
  document.addEventListener("keydown", onKey, opts);
  window.addEventListener("scroll", onScroll, opts);
  document.documentElement.style.cursor = "crosshair";

  const choose = (el: Element) => {
    stop();
    hint.remove();
    tag.remove();
    box.remove();
    openEditor(el, null);
  };

  const stop = () => {
    document.removeEventListener("mousemove", onMove, opts);
    document.removeEventListener("click", onClick, opts);
    document.removeEventListener("mousedown", block, opts);
    document.removeEventListener("mouseup", block, opts);
    document.removeEventListener("keydown", onKey, opts);
    window.removeEventListener("scroll", onScroll, opts);
    document.documentElement.style.cursor = "";
  };
  stopPicking = stop;
}

// ---------- step 2: make it pretty ----------

async function editSaved(id: string) {
  const rules = await customStyles.settings.rules.get();
  const rule = rules.list.find((r) => r.id === id);
  if (!rule) return;
  closeLayer();
  const el = isValidSelector(rule.selector) ? document.querySelector(rule.selector) : null;
  el?.scrollIntoView({ block: "center", behavior: "smooth" });
  openEditor(el, rule);
}

function openEditor(el: Element | null, existing: StyleRule | null) {
  const layer = ensureLayer();

  const similar = el ? similarSelector(el) : existing!.selector;
  const exact = el ? exactSelector(el) : existing!.selector;
  const count = (sel: string) => (isValidSelector(sel) ? document.querySelectorAll(sel).length : 0);

  let selector = existing?.selector ?? similar;
  let name = existing?.name ?? (el ? friendlyName(el) : "My style");
  const values: StyleValues = structuredClone(existing?.styles ?? {});

  // turn the saved version off while editing so the preview shows exactly what you set
  if (existing) {
    const saved = document.querySelector<HTMLStyleElement>(`style[${RULE_ATTR}="${existing.id}"]`);
    if (saved?.sheet) saved.sheet.disabled = true;
  }

  const preview = document.createElement("style");
  preview.setAttribute(PREVIEW_ATTR, "");
  (document.head ?? document.documentElement).appendChild(preview);

  const matchBoxes: HTMLElement[] = [];
  const showMatches = () => {
    matchBoxes.forEach((b) => b.remove());
    matchBoxes.length = 0;
    if (!isValidSelector(selector)) return;
    Array.from(document.querySelectorAll(selector))
      .slice(0, 60)
      .forEach((m) => {
        const b = document.createElement("div");
        b.className = "box match";
        placeBox(b, m);
        layer.appendChild(b);
        matchBoxes.push(b);
      });
  };
  const onScroll = () => showMatches();
  window.addEventListener("scroll", onScroll, { capture: true });

  const update = () => {
    preview.textContent = ruleCss({ selector, styles: values });
    showMatches();
  };

  const panel = document.createElement("div");
  panel.className = "panel";
  layer.appendChild(panel);

  const render = () => {
    const similarCount = count(similar);
    panel.innerHTML = `
      <header>
        <h2>${existing ? "Edit style" : "Style this"}</h2>
        <input type="text" data-k="name" value="${escapeHtml(name)}" aria-label="Name" />
        ${
          similar === exact && !existing
            ? ""
            : `<div class="scope">
            <label class="${selector === similar ? "on" : ""}"><input type="radio" name="scope" data-scope="similar" ${selector === similar ? "checked" : ""}/>
              Everything like this <small>(${similarCount} on this page)</small></label>
            <label class="${selector === exact ? "on" : ""}"><input type="radio" name="scope" data-scope="exact" ${selector === exact ? "checked" : ""}/>
              Just this one</label>
          </div>`
        }
        <p class="note">Changes apply on every Schoolbox page${selector === similar ? ", to everything that looks like this" : ""}.</p>
      </header>
      <div class="body">
        ${colourRow("Background", "background")}
        ${colourRow("Text colour", "color")}
        ${rangeRow("Corner roundness", "radius", 0, 40, "px")}
        <div class="row"><div class="label">Shadow ${resetBtn("shadow")}</div>
          <div class="seg">${(["none", "soft", "strong"] as ShadowLevel[])
            .map((s) => `<button data-shadow="${s}" class="${values.shadow === s ? "on" : ""}">${s[0]!.toUpperCase() + s.slice(1)}</button>`)
            .join("")}</div></div>
        ${rangeRow("Border thickness", "borderWidth", 0, 8, "px")}
        ${values.borderWidth ? colourRow("Border colour", "borderColor") : ""}
        ${rangeRow("Text size", "fontSize", 10, 36, "px")}
        ${rangeRow("See-through", "opacity", 10, 100, "%", 100)}
        <label class="check"><input type="checkbox" data-k="glass" ${values.glass ? "checked" : ""}/> Frosted glass</label>
        <p class="note">Glass blurs whatever is behind it. Like animated backgrounds, it uses more battery.</p>
        <label class="check"><input type="checkbox" data-k="hidden" ${values.hidden ? "checked" : ""}/> Hide it completely</label>
      </div>
      <footer>
        ${existing ? `<button class="btn danger" data-act="delete">Delete</button>` : ""}
        <button class="btn ghost" data-act="cancel">Cancel</button>
        <button class="btn primary" data-act="save">Save</button>
      </footer>`;
  };

  const colourRow = (label: string, key: "background" | "color" | "borderColor") => {
    const value = values[key];
    const custom = value && value.startsWith("#") ? value : "#888888";
    return `<div class="row"><div class="label">${label} ${resetBtn(key)}</div><div class="swatches">
      ${themeColours
        .map(
          (t) =>
            `<button class="sw ${t.value === "transparent" ? "clear" : ""} ${value === t.value ? "on" : ""}" title="${t.name}" data-colour="${key}" data-value="${escapeHtml(t.value)}" style="${t.value === "transparent" ? "" : `background:${t.value}`}"></button>`,
        )
        .join("")}
      <input type="color" data-custom="${key}" value="${custom}" title="Pick any colour" />
    </div></div>`;
  };
  const rangeRow = (label: string, key: "radius" | "borderWidth" | "fontSize" | "opacity", min: number, max: number, unit: string, def?: number) => {
    const v = values[key] ?? def ?? min;
    return `<div class="row"><div class="label">${label} <span>${values[key] === undefined ? "" : `${v}${unit} `}${resetBtn(key)}</span></div>
      <input type="range" min="${min}" max="${max}" value="${v}" data-range="${key}" /></div>`;
  };
  const resetBtn = (key: keyof StyleValues) =>
    values[key] === undefined ? "" : `<button class="reset" data-reset="${key}">Reset</button>`;

  const finish = () => {
    window.removeEventListener("scroll", onScroll, { capture: true });
    closeLayer();
  };

  panel.addEventListener("input", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.k === "name") name = t.value;
    else if (t.dataset.range) {
      (values as Record<string, number>)[t.dataset.range] = Number(t.value);
      update();
    } else if (t.dataset.custom) {
      (values as Record<string, string>)[t.dataset.custom] = t.value;
      update();
    }
  });
  panel.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.scope) selector = t.dataset.scope === "similar" ? similar : exact;
    else if (t.dataset.k === "glass" || t.dataset.k === "hidden") values[t.dataset.k] = t.checked || undefined;
    else if (t.dataset.range || t.dataset.custom) {
      // redraw after you let go of a slider so the reset button shows up
    } else return;
    update();
    render();
  });
  panel.addEventListener("click", async (e) => {
    const t = (e.target as HTMLElement).closest("button");
    if (!t) return;
    if (t.dataset.colour) {
      (values as Record<string, string>)[t.dataset.colour] = t.dataset.value!;
    } else if (t.dataset.shadow) {
      values.shadow = t.dataset.shadow as ShadowLevel;
    } else if (t.dataset.reset) {
      delete values[t.dataset.reset as keyof StyleValues];
      if (t.dataset.reset === "borderWidth") delete values.borderColor;
    } else if (t.dataset.act === "cancel") {
      return finish();
    } else if (t.dataset.act === "delete" && existing) {
      const rules = await customStyles.settings.rules.get();
      await customStyles.settings.rules.set({ list: rules.list.filter((r) => r.id !== existing.id) });
      return finish();
    } else if (t.dataset.act === "save") {
      const rules = await customStyles.settings.rules.get();
      const rule: StyleRule = {
        id: existing?.id ?? `s${Date.now()}`,
        name: name.trim() || "My style",
        selector,
        enabled: true,
        styles: values,
      };
      const list = existing ? rules.list.map((r) => (r.id === existing.id ? rule : r)) : [...rules.list, rule];
      await customStyles.settings.rules.set({ list });
      await customStyles.toggle.set({ toggle: true });
      return finish();
    } else return;
    update();
    render();
  });

  render();
  update();
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
