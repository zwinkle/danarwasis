# Migrasi dan Modernisasi Situs (Astro → Cloudflare)

Dokumen kerja untuk migrasi `danarwasis.my.id` dari Netlify SSR ke Cloudflare
Workers Static Assets, sekaligus merapikan sumber konten dan stack.

## Keputusan

| Topik | Keputusan |
|---|---|
| Rendering | Full static (SSG). Tidak ada SSR/edge function untuk halaman publik. |
| Urutan kerja | Phase 1: static-ize (tetap Netlify) → Phase 2: Cloudflare + sumber konten Git → Phase 3: atribusi & polish. |
| Sumber konten akhir | Markdown/YAML di Git, diedit lewat CMS visual (Pages CMS), commit otomatis ke repo. |
| Deploy | Cloudflare Workers Builds terhubung ke GitHub (build & deploy dari `main`, preview per branch). |
| Atribusi | Footer terlihat + `CREDITS.md` + README. Komentar HTML asli di footer dan `LICENSE` tidak diubah. |

## Arsitektur target

```
GitHub (main) ──► Cloudflare Workers Builds ──► Worker "danarwasis"
                        │                        └── Static Assets (dist/)
                        └── build env: NOTION_TOKEN, NOTION_BD_ID (Phase 1)
DNS Cloudflare ──► Worker route (danarwasis.my.id, www)
```

Phase 1 masih memakai Notion sebagai sumber saat **build**; Phase 2 memindahkan
konten ke repo sehingga build tidak lagi butuh Notion.

## Phase 1 — Static (status: dikerjakan di branch `feat/static-phase1`)

Perubahan:

- `astro.config.mjs`: `output: "static"`, adapter Netlify dan `edgeMiddleware` dihapus.
- `src/pages/blog/[slug].astro` dan `src/pages/blog/tags/[slug].astro`: ditambah
  `getStaticPaths()`, `prerender = false` dihapus.
- Script auto-refresh 60 detik dan JSON inline dihapus dari `blog/index.astro`,
  `blog/[slug].astro`; `src/pages/api/**` dihapus.
- `netlify/functions/notion-webhook.ts` dihapus (tidak dipakai).
- `src/content/config.ts` (collection `notionLoader` yang tidak pernah dipakai
  `getCollection`) dihapus; draft `diterima-di-pti-ums.md` dipindah ke `drafts/`.
  Efeknya `astro sync` tidak lagi memanggil Notion, sehingga `astro check` bisa
  jalan tanpa kredensial.
- `bun.lockb` dihapus agar hanya `package-lock.json` (npm) yang dipakai.
- `wrangler.jsonc` ditambahkan (assets `./dist`, `not_found_handling: 404-page`).
- Dependency tak terpakai dihapus: `@astrojs/netlify`, `@netlify/functions`,
  `@upstash/redis`, `@astrojs/mdx`, `astro-expressive-code` (+2 plugin), `@types/bun`.
- Font di-self-host (`public/fonts`, 3 file variable woff2 ~114 KB). `presetWebFonts`
  dihapus karena menarik Google Fonts saat build dan timeout di container CI.

Build memerlukan env (lokal: `.env`, CI: **Settings → Build → Build variables and
secrets**). Ini **build-time**, bukan runtime: Worker yang di-deploy hanya
menyajikan `dist/` (assets-only, tanpa `main`), sehingga `vars` runtime tidak
pernah dibaca sedangkan `astro build` hanya melihat `process.env` container CI.

```
NOTION_TOKEN=...        # integration token Notion (read-only ke database blog)
NOTION_BD_ID=...        # ID database blog
```

### Validasi

```bash
npm ci
npm run build          # astro sync && astro check && astro build
npx wrangler dev       # serve dist/ lewat workerd
```

Yang diperiksa: `/`, `/blog`, satu `/blog/<slug>`, satu `/blog/tags/<tag>`,
`/portfolio`, `/projects`, `/rss.xml`, `/robots.txt`, `/sitemap-index.xml`,
dan URL tidak dikenal → halaman 404.

### Rollback Phase 1

`git revert` commit phase 1 di `main`; Netlify tetap bisa build versi lama.
Karena belum ada perubahan DNS pada phase ini, rollback tidak menyentuh DNS.

## Workers Builds (validasi tanpa DNS)

Dashboard Cloudflare → Workers & Pages → Create → Connect to Git, pilih repo
`zwinkle/danarwasis`.

| Setting | Nilai |
|---|---|
| Project name | `danarwasis` |
| Production branch | `feat/static-phase1` (sementara; ganti ke `main` setelah merge) |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| Build variables | `NODE_VERSION=22`, `NOTION_TOKEN`, `NOTION_BD_ID` |

Jangan tambahkan custom domain atau ubah DNS pada tahap ini. Hasil build berupa
URL `https://danarwasis.<subdomain>.workers.dev`.

Validasi lokal yang sudah dilakukan: `npx wrangler deploy --dry-run` membaca 31
file dari `dist/`, worker assets-only, tanpa binding. Smoke test `wrangler dev`:
semua rute utama 200, URL asing 404 kustom, `/blog` → 307 ke `/blog/`
(normalisasi trailing slash).

## Phase 2 — Cloudflare Workers + konten Git

1. Export konten Notion ke Markdown (`src/content/blog/*.md`), pindahkan
   `projects.yml` dan `caseStudies` ke content collection.
2. `src/content.config.ts` dengan `glob()` loader + schema zod; hapus
   `src/lib/notion.ts`, `notion-astro-loader`, `@notionhq/client`, collection
   `notionLoader` yang tidak terpakai.
3. Upgrade Astro 5.7 → 7.4 (butuh Node ≥ 22.23.4), UnoCSS 0.61 → 66
   (`presetUno` → `presetWind3`).
4. Workers Builds: connect repo, build command `npm run build`,
   deploy command `npx wrangler deploy`, env `NODE_VERSION=22`.

## Cutover DNS (setelah Phase 2 tervalidasi di `*.workers.dev`)

| Record | Sekarang (Netlify) | Setelah cutover |
|---|---|---|
| `danarwasis.my.id` A | `75.2.60.5` (DNS only) | dihapus, diganti Worker custom domain / route |
| `www` CNAME | `danarwasis.netlify.app` | Worker custom domain |

Rollback cutover (TTL saat ini 70–224 detik): kembalikan A `75.2.60.5` dan
CNAME `www` → `danarwasis.netlify.app`. Jangan hapus site Netlify sampai
cutover stabil minimal 7 hari.

## Catatan / known issues

- `src/pages/privacy.md` masih menyebut Netlify sebagai hosting; perbarui saat
  cutover Cloudflare.
- Selama Phase 1, `astro build` tetap membutuhkan Notion (blog diambil saat build);
  `astro check` tidak.
- `src/pages/rss.xml.js` mengisi `author: "Andika"` (nama penulis template asli);
  perlu dikoreksi ke pemilik situs.
- Draft `drafts/diterima-di-pti-ums.md` belum menjadi halaman; diputuskan pada Phase 2
  (dipublikasikan sebagai Markdown atau dihapus).
