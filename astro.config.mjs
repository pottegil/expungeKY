import { defineConfig } from "astro/config";

const sites = {
  production: "https://expungeky.com",
  test: "https://expungeky.gill-potter.com",
};

export default defineConfig({
  site: sites[process.env.SITE_ENV] ?? "http://localhost:4321",
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
});
