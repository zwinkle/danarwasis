# Migrasi dan Modernisasi Situs (Astro → Cloudflare)

Dokumen kerja untuk migrasi `danarwasis.my.id` dari Netlify SSR ke Cloudflare
Workers Static Assets, sekaligus merapikan sumber konten dan stack.

## Keputusan

| Topik | Keputusan |
|---|---|
| Rendering | Full static (SSG). Tidak ada SSR/edge function untuk halaman publik. |
| Urutan kerja | Phase 1: static-ize (tetap Netlify) → Phase 2: Cloudflare + sumber konten Git → Phase 3: atribusi & polish. |
| Status | Phase 1 selesai & tervalidasi di `*.workers.dev`; Phase 2 (konten Git + CMS) selesai di branch `feat/static-phase1`. |
| Sumber konten akhir | Markdown/YAML di Git, diedit lewat CMS visual (Pages CMS), commit otomatis ke repo. |
| Deploy | Cloudflare Workers Builds terhubung ke GitHub (build & deploy dari `main`, preview per branch). |
| Atribusi | Footer terlihat + `CREDITS.md` + README. Komentar HTML asli di footer dan `LICENSE` tidak diubah. |

## Arsitektur target

```
GitHub (main) ──► Cloudflare Workers Builds ──► Worker "danarwasis"
                        │                        └── Static Assets (dist/)
                        └── build env: hanya NODE_VERSION (tanpa secret)
DNS Cloudflare ──► Worker route (danarwasis.my.id, www)
```

Sejak Phase 2 seluruh konten berasal dari repo (Markdown/YAML), sehingga build
tidak memerlukan kredensial Notion maupun akses jaringan keluar.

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

Selama Phase 1, build memerlukan env Notion (lokal: `.env`, CI: **Settings →
Build → Build variables and secrets**). Ini **build-time**, bukan runtime: Worker
yang di-deploy hanya menyajikan `dist/` (assets-only, tanpa `main`), sehingga
`vars` runtime tidak pernah dibaca sedangkan `astro build` hanya melihat
`process.env` container CI. **Phase 2 menghapus kebutuhan ini** — `NOTION_TOKEN`
dan `NOTION_BD_ID` sudah tidak dibaca siapa pun dan boleh dihapus dari dashboard.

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
| Build variables | `NODE_VERSION=22` (token Notion tidak diperlukan lagi) |

Jangan tambahkan custom domain atau ubah DNS pada tahap ini. Hasil build berupa
URL `https://danarwasis.<subdomain>.workers.dev`.

Validasi lokal yang sudah dilakukan: `npx wrangler deploy --dry-run` membaca 31
file dari `dist/`, worker assets-only, tanpa binding. Smoke test `wrangler dev`:
semua rute utama 200, URL asing 404 kustom, `/blog` → 307 ke `/blog/`
(normalisasi trailing slash).

## Phase 2 — Konten dari Git + CMS (status: selesai di branch `feat/static-phase1`)

Sumber konten sekarang file di repo, bukan Notion:

| Konten | Lokasi | Dibaca oleh |
|---|---|---|
| Artikel blog | `src/content/blog/<slug>.md` | `blog/index.astro`, `blog/[slug].astro`, `blog/tags/[slug].astro`, `rss.xml.js` |
| Case study portfolio | `src/content/caseStudies/<slug>.md` | `portfolio.astro`, `portfolio/[slug].astro` |
| Daftar proyek | `src/data/projects.yml` | `projects.astro` |

Perubahan kode:

- `src/content.config.ts`: collection `blog` dan `caseStudies` dengan `glob()`
  loader + schema zod (`title`, `description`, `date`, `tags`, `draft`, …).
  Frontmatter salah tipe menggagalkan `astro check`, bukan menghasilkan halaman rusak.
- Halaman blog/tag/RSS membaca `getCollection('blog')`; `render(post)` menggantikan
  pipeline `notion-rehype-k`/`rehype-toc`/shiki manual.
- `getStaticPaths()` menghasilkan slug dari nama file (`post.id`), sehingga URL
  `/blog/<slug>/` tidak berubah dan tetap kompatibel dengan URL lama.
- `portfolio/[slug].astro` + `CaseStudyLayout.astro` menggantikan halaman Markdown
  `src/pages/portfolio/*.md`; daftar portfolio tidak lagi menduplikasi judul/ringkasan.
- Gaya `.prose` untuk halaman detail dipindah ke `src/styles/prose-page.css` agar
  dipakai bersama `PlainMarkdown.astro` dan `CaseStudyLayout.astro`.
- Dihapus: `src/lib/notion.ts`, `public/katex.css`, dependency `@notionhq/client`,
  `notion-astro-loader`, `@shikijs/rehype`, `rehype-external-links`,
  `rehype-accessible-emojis`.
- `.pages.yml`: konfigurasi Pages CMS (blog, case study, daftar proyek). Media
  upload masuk ke `public/images/` dan ditulis sebagai path `/images/...`.

Kebijakan gambar: gambar konten **di-host di repo** (`public/images/...`), bukan
URL host eksternal. Cover lama (`pingvin.danarwasis.my.id`) sudah mati (host
Zeabur mengembalikan halaman error), jadi field `thumbnail` dikosongkan, bukan
dipertahankan sebagai URL rusak.

### Struktur media dan alur kerja CMS

Gambar konten disimpan **per artikel**, bukan flat:

```
public/images/blog/
└── diterima-di-pti-ums/
    └── cover.webp        →  /images/blog/diterima-di-pti-ums/cover.webp
```

`.pages.yml` memakai media bernama `blog` (`input: public/images/blog`,
`output: /images/blog`), jadi field cover di CMS hanya menampilkan isi folder
blog. Cover contoh ini 2086x1173 JPEG 544 KB (berisi EXIF/GPS) dioptimasi
menjadi 1600x900 WebP 173 KB tanpa metadata.

`src/data/projects.yml` sekarang berupa **array kategori**, bukan object
`network/python/web/college`. Alasannya: `type: file` + `fields` di Pages CMS
hanya bisa mengedit key yang dideklarasikan, sehingga kategori baru tidak bisa
ditambah dari UI. Dengan bentuk array (`list: true` + field `category`), kategori
bisa ditambah/dihapus/diurutkan dari menu **Proyek**.

Label CMS: **Blog**, **Portofolio**, **Proyek** (nilai `name` tetap
`blog`/`caseStudies`/`projects` karena itu identitas, bukan tampilan).

Slug: `filename: "{primary}.md"` default `field: false`, artinya nama file
dibentuk dari judul **saat artikel dibuat** dan tidak ikut berubah saat judul
diedit kemudian — URL lama tetap aman.

### Membatasi jumlah build saat mengedit banyak konten

Pages CMS tidak punya tombol "simpan semua": setiap simpan = satu commit =
satu build. Untuk menghindari build beruntun:

1. Cloudflare → Worker `danarwasis` → **Settings → Build → Branch control**,
   pastikan production branch hanya branch produksi.
2. Matikan **preview builds** (atau biarkan preview, tapi jangan edit di branch
   produksi). Edit konten di branch kerja, mis. `content`.
3. Di Pages CMS pilih branch `content`. Commit masuk ke sana tanpa memicu build
   produksi.
4. Setelah semua perubahan selesai, merge `content` → branch produksi satu kali
   → satu build, satu deploy.

Alternatif kalau ingin melihat hasil sambil menulis: `npm run dev` lokal (tidak
memakai build CI sama sekali).

### Langkah lanjutan (terpisah dari Phase 2)

1. Upgrade Astro 5.7 → 7.4 (butuh Node ≥ 22.23.4), UnoCSS 0.61 → 66
   (`presetUno` → `presetWind3`).
2. Aktifkan repo di [pagescms.org](https://app.pagescms.org), pilih branch kerja,
   lalu edit konten lewat UI (setiap simpan = commit).
3. Hapus `NOTION_TOKEN`/`NOTION_BD_ID` dari Workers Builds variables.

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
- Author RSS sudah diganti dari nama penulis template ke pemilik situs
  (`<author>Zwinkle</author>` per item).
- `drafts/diterima-di-pti-ums.md` sudah dipublikasikan sebagai
  `src/content/blog/diterima-di-pti-ums.md` dan file draftnya dihapus.
- Tautan internal blog memakai trailing slash (`/blog/<slug>/`) supaya tidak ada
  hop 307 dari `auto-trailing-slash`.
