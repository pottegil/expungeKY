import { defineConfig } from "astro/config";
import preact from "@astrojs/preact";

const sites = {
  production: "https://expungeky.com",
  test: "https://expungeky.gill-potter.com",
};

export default defineConfig({
  site: sites[process.env.SITE_ENV] ?? "http://localhost:4321",
  output: "static",
  trailingSlash: "always",
  integrations: [preact()],
  build: { format: "directory" },
});
