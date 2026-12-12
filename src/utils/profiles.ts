import { browser } from "#imports";
import { profiles } from "./storage";
import type { SettingsV2 } from "./storage";

// what a profile saves: theme/colours + every feature and tweak toggle
const isProfileKey = (key: string) =>
  !key.endsWith("$") && (key === "globalSettings" || key.startsWith("plugin-") || key.startsWith("snippet-"));

async function snapshot(): Promise<Record<string, unknown>> {
  const all = await browser.storage.local.get(null);
  return Object.fromEntries(Object.entries(all).filter(([key]) => isProfileKey(key)));
}

async function saveActive() {
  const current = await profiles.get();
  const active = current.list[current.active];
  if (active) {
    active.data = await snapshot();
    await profiles.set(current);
  }
}

async function load(data: Record<string, unknown>) {
  const all = await browser.storage.local.get(null);

  // the main on/off switch isn't part of profiles
  const mainSwitch = (all.globalSettings as SettingsV2 | undefined)?.global;

  // anything the profile doesn't have goes back to default
  const stale = Object.keys(all).filter((key) => isProfileKey(key) && !(key in data));
  if (stale.length) await browser.storage.local.remove(stale);

  const next = structuredClone(data);
  if (next.globalSettings && mainSwitch !== undefined) {
    (next.globalSettings as SettingsV2).global = mainSwitch;
  }
  await browser.storage.local.set(next);
}

export async function switchProfile(id: string) {
  const current = await profiles.get();
  if (id === current.active || !current.list[id]) return;

  await saveActive();
  const fresh = await profiles.get();
  await load(fresh.list[id]!.data);
  fresh.active = id;
  await profiles.set(fresh);
}

export async function createProfile(name: string) {
  await saveActive();
  const current = await profiles.get();
  const id = `p${Date.now()}`;
  // new profile = copy of what WE have got now
  current.list[id] = { name: name.trim() || "New profile", data: await snapshot() };
  current.active = id;
  await profiles.set(current);
}

export async function renameProfile(id: string, name: string) {
  const current = await profiles.get();
  const profile = current.list[id];
  if (!profile || !name.trim()) return;
  profile.name = name.trim();
  await profiles.set(current);
}

export async function deleteProfile(id: string) {
  const current = await profiles.get();
  const ids = Object.keys(current.list);
  if (ids.length <= 1 || !current.list[id]) return;

  if (current.active === id) {
    await switchProfile(ids.find((other) => other !== id)!);
  }
  const fresh = await profiles.get();
  delete fresh.list[id];
  await profiles.set(fresh);
}

// reload the schoolbox tab the popup was opened on
export async function refreshActiveTab() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id !== undefined) await browser.tabs.reload(tab.id);
}
