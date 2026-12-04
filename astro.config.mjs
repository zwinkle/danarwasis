import UnoCss from "unocss/astro";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import yaml from "@rollup/plugin-yaml";

// https://astro.build/config
export default defineConfig({
  site: "https://danarwasis.my.id",
  output: "static",
  // Astro 7 mengubah default ke 'jsx' (spasi antar-elemen inline dihapus,
  // seperti React). 'true' mempertahankan perilaku HTML-aware Astro 5/6 agar
  // spasi di navigasi dan footer tidak hilang.
  compressHTML: true,
  vite: {
    plugins: [ yaml() ]
  },
  integrations: [
    sitemap({
      changefreq: 'monthly',
      'priority': 0.7,
      'lastmod': new Date(),
    }),
    UnoCss({ injectReset: true }),
  ],
});
