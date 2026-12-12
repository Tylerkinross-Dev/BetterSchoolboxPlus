import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";
import { APP_DESCRIPTION, APP_NAME, AUTHOR_URL } from "./src/utils/constants";

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifest: {
    name: APP_NAME,
    description: APP_DESCRIPTION,
    homepage_url: AUTHOR_URL,
    action: { default_title: APP_NAME },
    // every school has its own schoolbox url so we need access to all sites to find it. not spying, promise
    host_permissions: ["http://*/*", "https://*/*"],
    permissions: ["storage"],
  },
  srcDir: "src",
  outDir: "dist",
  modules: ["@wxt-dev/module-svelte"],
  imports: false,
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
