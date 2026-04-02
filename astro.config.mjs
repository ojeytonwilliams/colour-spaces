// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

const site = "https://ojeytonwilliams.github.io";
const repositoryBase = "/colour-spaces";

// https://astro.build/config
// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  base: repositoryBase,
  integrations: [react()],
  output: "static",
  server: { host: true },
  site,
});
