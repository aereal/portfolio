import { defineConfig } from "cf/config"

const config = defineConfig({
  worker: {
    name: "aereal-org",
    compatibilityDate: "2026-12-25",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
    domains: ["aereal.org"],
    workersDev: true,
    previewUrls: true,
  },
})
export default config
