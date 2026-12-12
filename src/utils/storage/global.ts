import { storage } from "#imports";
import { StorageState } from "./state.svelte";
import type * as Types from "./types";

export const globalSettings = new StorageState(
  storage.defineItem<Types.SettingsV2>("local:globalSettings", {
    version: 2,
    fallback: {
      global: true,
      plugins: true,
      themes: true,
      snippets: true,

      themeFlavour: "charcoal",
      themeAccent: "green",

      userSnippets: {},
    },
  }),
);

export const profiles = new StorageState(
  storage.defineItem<Types.Profiles>("local:profiles", {
    fallback: {
      active: "default",
      list: {
        default: { name: "Default", data: {} },
      },
    },
  }),
);

export const schoolboxUrls = new StorageState(
  storage.defineItem<Types.SchoolboxUrls>("local:urls", {
    version: 1,
    fallback: {
      urls: ["https://help.schoolbox.com.au"],
    },
  }),
);
