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

## Phase 3 — Polish, atribusi, dan konten yang bisa diedit (status: selesai)

### Atribusi template

- `CREDITS.md` + bagian *Credits* di README menyebut fork dari
  [xirf/xirf-portofolio](https://github.com/xirf/xirf-portofolio) (MIT,
  `Copyright (c) 2024 Andika N.P.`).
- Footer: paragraf "Dibuat oleh … menggunakan Astro, UnoCSS" ditambah keterangan
  template asal + tautan. Komentar HTML permintaan penulis template **tidak diubah**,
  dan `LICENSE` tidak disentuh.

### Bug "©" tampil sebagai "Â©"

Akar masalah bukan font: `PostHogLayout` merender blok `<html><head>` sendiri yang
membungkus `Layout`, sehingga skrip PostHog (≈2 KB) berada **sebelum**
`<meta charset="utf-8">` dan tag charset jatuh di byte 2114. HTML hanya menghormati
deklarasi charset pada 1024 byte pertama, jadi browser jatuh ke windows-1252 dan
`©` (UTF-8 `C2 A9`) terbaca `Â©`. Teks Indonesia lain tidak terpengaruh karena ASCII.

Perbaikan:

- `PostHogLayout`/`components/posthog.astro` dihapus (PostHog juga dimatikan), jadi
  `Layout` adalah satu-satunya pemilik `<html>/<head>/<body>`.
- Footer memakai entitas `&copy;` (ASCII, aman terhadap salah tebak charset) dan
  tahun dihitung saat build, bukan lewat JS.
- Verifikasi: `<meta charset>` kembali di byte 44 pada semua halaman hasil build
  (`dist/index.html`, `dist/privacy/index.html`, dst).

Aturan ke depan: jangan membungkus `Layout.astro` dengan komponen lain yang menulis
`<html>`/`<head>`; tambahkan tag/meta lewat `BaseHead.astro`.

### Toggle tema: kilatan saat beralih ke mode gelap

Versi sebelumnya membalik arah animasi `clip-path` untuk arah terang→gelap dan
memindahkan `z-index` pseudo-element berdasarkan kelas `.dark`, sehingga arah ganti
tema tidak simetris.

Diukur dengan screencast CDP (setiap frame compositor, luminansi rata-rata
0–255) saat terang → gelap:

- Implementasi lama: `240 → 22 → 240 → 23`. Halaman sempat gelap, lalu tertutup
  kembali oleh snapshot terang, lalu gelap lagi — inilah blink yang terlihat.
- Implementasi baru: `240 → 236 → 222 → 199 → 168 → 133 → 103 → 78 → 56 → 37 → 27 → 23`
  (monoton menurun). Arah gelap → terang juga monoton naik.

Perbaikan (`src/components/ToggleTheme.astro`, `src/styles/global.css`):

- Animasi `clip-path` selalu diterapkan pada `::view-transition-new(root)`
  (lingkaran membesar dari titik klik) untuk **kedua arah**;
  `::view-transition-old(root)` tetap statis di bawahnya (`z-index` 1 vs 2).
- `html` diberi `background-color` eksplisit untuk tema terang/gelap plus
  `color-scheme`, supaya area yang belum tertutup snapshot tidak diwarnai backdrop
  putih bawaan browser.
- Satu listener klik terdelegasi di `document` (dipasang sekali, penjaga
  `window.__themeToggleReady`), bukan per tombol, agar `ClientRouter` tidak
  menumpuk listener setiap navigasi.
- `transitioning` mencegah klik beruntun memicu dua view transition sekaligus.

### Konten yang bisa diedit dari Pages CMS

| Menu CMS | Sumber | Catatan |
|---|---|---|
| Beranda | `src/content/home/beranda.md` | Nama, sapaan, peran, label sosial, tautan sosial, dan paragraf perkenalan (Markdown). `operations.create/delete: false` supaya tetap satu file. |
| Blog | `src/content/blog/*.md` | Frontmatter + body rich-text. Nama file = slug URL. |
| Portofolio | `src/content/caseStudies/*.md` | Case study, tampil di `/portfolio/`. |
| Proyek | `src/data/projects.yml` | Daftar kategori + proyek (ikon Solar, `url` kosong = tanpa tautan). |
| Judul Halaman | `src/data/headers.yml` | Judul/tagline/deskripsi halaman Blog, Portofolio, Proyek + field SEO. |

Field SEO: `seoTitle`/`seoDescription` kosong akan memakai `title`/`description`,
jadi halaman tidak pernah kehilangan `<title>` atau meta description.

### PostHog dihapus

`src/components/posthog.astro` dan `src/layouts/PostHogLayout.astro` dihapus, seluruh
halaman memakai `Layout` langsung. Tidak ada analitik pihak ketiga yang dimuat, dan
`src/pages/privacy.md` diperbarui: hosting disebut Cloudflare Workers (static assets)
+ DNS Cloudflare, tanpa cookie, tanpa analitik. `src/components/Cookie.astro` yang
tidak terpakai juga dihapus.

## Phase 4 — Upgrade Astro 7 + UnoCSS 66

Alasan upgrade: Astro 5.7 dan UnoCSS 0.61 sudah tertinggal (Vite 5, presets lama)
dan makin sulit dapat perbaikan. Target: Astro 7.4, UnoCSS 66, Vite 8,
TypeScript 5.9, Node >= 22.23.4.

### Prasyarat Node

Astro 7 mensyaratkan Node **>= 22.23.4**; sebelumnya mesin ini memakai Node
22.23.3 yang dibundel Pi (`~/.local/share/pi-node/current/bin/node`).

| Kebutuhan | Nilai |
|---|---|
| Node build lokal | `v26.14.0` lewat nvm (`~/.nvm`), alias `default` = `lts/*` |
| Node runtime Pi | tetap `pi-node` 22.23.3, diletakkan **paling akhir** di `PATH` (`~/.zshenv`) |
| Node build Cloudflare | 22.23.5 (sudah memenuhi syarat), tidak perlu diubah |

Backup `~/.zshenv` sebelum diubah: `~/.zshenv.bak-20261204-235012`. Kalau perlu
kembali ke perilaku lama, pulihkan file itu lalu hapus `~/.nvm`.

Build manual di workstation:

```bash
export PATH="$HOME/.nvm/versions/node/v26.14.0/bin:$PATH"
npm run build
```

### Perubahan kode yang wajib

| File | Perubahan | Alasan |
|---|---|---|
| `package.json` | `astro@^7.4.14`, `unocss`/`@unocss/astro`/`@unocss/reset@^66.13.1`, `vite@8`, `typescript@5.9` | target upgrade |
| `unocss.config.ts` | `presetUno` -> `presetWind3` | `presetUno` dihapus di UnoCSS 66 |
| `astro.config.mjs` | `compressHTML: true` | Astro 7 mengubah default whitespace/HTML handling |
| `src/content.config.ts` | `import { z } from "astro/zod"` | `z` dari `astro:content` sudah deprecated |
| `src/pages/404.astro` | satu `</div>` penutup yang hilang | `astro check` Astro 7 menolak tag tidak tertutup (185 error) |
| `src/styles/prose-page.css` | menggantikan `presetTypography` | lihat di bawah |

### Tipografi artikel: `presetTypography` dipindahkan ke CSS sendiri

`presetTypography` UnoCSS 66 ditulis ulang (port plugin typography Tailwind v4).
Efeknya bukan sekadar kosmetik: warna teks berubah ke abu-abu Tailwind
(`--un-prose-*` bawaan, bukan warna tema), heading `h1` jadi 800 dengan margin 0,
jarak paragraf/list/hr/table berubah, dan lebar `.prose` dipatok `65ch`. Rata-rata
halaman artikel jadi 500 px lebih pendek/tinggi.

Karena itu preset dilepas dan aturan preset versi lama ditulis eksplisit di
`src/styles/prose-page.css`, dimuat lewat `preflights` di `unocss.config.ts`
(bukan `import` di layout). Urutan CSS yang dihasilkan jadi sama seperti sebelum
upgrade: reset -> gaya artikel -> utilitas -> `global.css`. Konsekuensinya:

- Utilitas di dalam artikel (mis. `font-normal`, `decoration-none`) tetap menang
  atas gaya dasar artikel, seperti sebelumnya.
- `global.css` tetap boleh menimpa nilai dasar artikel (padding `pre`, latar `code`).
- Konsekuensi operasional: file itu dibaca saat konfigurasi UnoCSS dimuat, jadi
  mengubahnya saat `npm run dev` perlu restart dev server.
- Rata kanan-kiri (`text-justify`) dipasang eksplisit di `CaseStudyLayout.astro`
  dan `PlainMarkdown.astro` saja, karena yang live sekarang memang begitu; blog
  tetap rata kiri.

### Verifikasi anti-regresi visual

Upgrade tidak boleh mengubah tampilan. Pembuktian dilakukan dengan dua skrip
Playwright di `/tmp/pwcheck` (bukan bagian repo):

1. `stylecmp.cjs` — membandingkan computed style semua elemen di 10 halaman antara
   build lama (`/tmp/dist-astro5`, disajikan `python3 -m http.server 8124`) dan
   build baru (port 8123).
2. `pixcmp.cjs` — screenshot full-page lalu dibandingkan piksel demi piksel
   (`sharp`), untuk viewport 1280x900 dan 390x844, tema terang dan gelap.

Hasil akhir: **0 perbedaan computed style** dan **identik piksel demi piksel** di
10 halaman x 2 tema x 2 viewport. Satu-satunya selisih: `/404.html` 1-3 piksel
(delta warna <= 24/765) karena gradien kini diinterpolasi di ruang warna `oklch`.

Pemeriksaan fungsional (`verify.cjs`, 20 pemeriksaan) juga lulus di build baru:
charset UTF-8, footer + atribusi, konten dari CMS, toggle tema sekali klik tanpa
kilatan, `View Transition` aktif.

### Ikon dari CMS tidak muncul

Setelah migrasi ke upgrade, ikon sosial di beranda dan ikon nav/portofolio
tampil kosong (kotak tanpa gambar). Dua penyebab berbeda:

1. `facebook` ditulis `i-myna-brand-facebook` di frontmatter Markdown
   (`src/content/home/beranda.md`). UnoCSS hanya memindai file yang melewati
   pipeline Vite, sedangkan frontmatter Markdown tidak pernah lewat pipeline
   itu, sehingga kelasnya tidak pernah di-generate.
2. `i-myna-diagram` (ikon menu Portfolio di `Header.astro`) tidak ada di
   koleksi `@iconify-json/mynaui`; nama ikon yang salah tidak menghasilkan CSS
   dan tidak memunculkan error build.

Perbaikan:

- `unocss.config.ts` menambahkan `safelist` yang dibangun oleh
  `contentIconClasses()`: membaca `src/content/**/*.{md,mdx}` dan
  `src/data/**/*.{yml,yaml}`, mengambil semua token `i-myna-*`/`i-solar-*`, lalu
  memasukkannya ke safelist. Ikon baru dari CMS otomatis ikut ter-generate saat
  build tanpa perlu menyentuh config.
- `i-myna-diagram` diganti `i-myna-layers-three` (nama yang valid).
- Konsekuensi `npm run dev`: menambah ikon baru di CMS perlu restart dev server,
  karena safelist dihitung saat config dimuat.

Cara memverifikasi tanpa membuka browser: cari nama kelas ikon di CSS hasil build.
Kalau tidak ada, ikonnya tidak akan tampil.

```bash
grep -c "i-myna-brand-facebook" dist/_astro/*.css   # harus >= 1
```

### Header sticky, pita blur, dan judul halaman yang konsisten

**Header sticky (desktop >= 768px).** `Header.astro` sekarang membungkus `<nav>` di
dalam `<div id="site-header" class="site-header">` dan menambahkan
`<span class="site-header__fade">` sebagai **saudara** `<nav>`, bukan anaknya.
Skrip kecil menambahkan atribut `data-scrolled` saat `scrollY > 8`; CSS di
`global.css` (di dalam `@media (min-width: 768px)`) memadatkan padding vertikal
24px -> 8px (tinggi bar 72px -> 40px), memberi latar kaca
`rgb(239 241 245 / 82%)` (gelap: `rgb(17 18 21 / 78%)`), dan menampilkan pita.

Pita blur memakai **warna dan alpha yang sama** dengan header ditambah
`backdrop-filter: blur(14px) saturate(150%)` yang sama, lalu memudar lewat
`mask-image: linear-gradient(to bottom, #000 0%, rgb(0 0 0 / 60%) 55%, transparent)`.
Karena warnanya menyambung, batas bawah header tidak tampak sebagai garis:
selisih luminansi rata-rata antar baris di batas header hanya 0.12 (terang) dan
-0.37 (gelap) dari skala 0-255.

```
[ header kaca 82% + blur 14px ]   <- mengecil 72 -> 40 px
[ pita 32px: warna sama, mask ]   <- blur sama, memudar ke konten
[ konten mengalir normal        ]
```

Catatan penting yang sempat menjebak:

- `backdrop-filter` membuat elemen menjadi *backdrop root*. Pita yang diletakkan
  sebagai **anak** elemen ber-`backdrop-filter` tidak bisa memblur konten di
  belakangnya (efeknya nol, tanpa error). Karena itu pita harus saudara `<nav>`.
- `mask-image` pada elemen yang **sama** dengan `backdrop-filter` juga membuat
  blur tidak berefek di Chromium; mask harus di elemen terpisah.
- Garis pemisah header memakai warna gradasi (bukan `border`/`box-shadow`),
  sehingga tidak ada lompatan 1px yang menggeser konten.
- Di mobile (<= 767px) header tetap nav bawah `fixed`; pita `display: none` dan
  `data-scrolled` tidak berpengaruh. `prefers-reduced-motion` mematikan transisi.
- `html { scroll-padding-top: 6rem }` + `#main { scroll-margin-top: 6rem }`
  mencegah anchor/skip-link tertutup header.

Verifikasi cepat tanpa membuka browser (Playwright, lebar 1280):

```js
// sebelum & sesudah, ukur energi tepi baris tepat di bawah header
// rasio energi (dengan pita / tanpa pita) harus jauh di bawah 1
// contoh hasil: 0.13  -> konten benar-benar terblur
```

**Judul halaman daftar yang konsisten.** Sebelumnya Blog menampilkan tagline
sebaris dengan judul, Portofolio menyembunyikan tagline, dan Projects
menampilkannya di tengah; halaman tag bahkan menulis judul/deskripsi langsung di
kode. Sekarang semua memakai satu komponen `src/components/PageHeader.astro`:
judul `text-3xl lg:text-4xl` bold, tagline `font-light text-sm`, deskripsi
`opacity-75`, semuanya rata kiri dengan `gap-2`, dan jarak atas seragam
(`mt-12`, sehingga judul selalu 48px di bawah header). Isi ketiga blok berasal
dari `src/data/headers.yml` (menu **Judul Halaman** di CMS).

Halaman tag (`/blog/tags/<tag>/`) memakai `PageHeader` untuk judul tag + jumlah
postingan, dan `seoTitle`/`seoDescription` diambil dari `headers.blog` (bukan
string hardcode) supaya perubahan dari CMS ikut berlaku.

Cek konsistensi (semua halaman harus sama):

```js
// di /blog/, /portfolio/, /projects/:
document.querySelector("main h1").getBoundingClientRect().top  // 120 px
getComputedStyle(h1).fontSize        // 36px
getComputedStyle(tagline).fontSize   // 14px, fontWeight 300
getComputedStyle(deskripsi).opacity  // 0.75
```

### Rollback upgrade

```bash
git revert <commit-upgrade>   # atau: git checkout <commit-sebelum-upgrade> -- .
npm ci
npm run build
```

Tidak ada perubahan data/state: seluruh upgrade hanya file konfigurasi, kode, CSS,
dan `package-lock.json`.

## Preview, staging, dan produksi

`wrangler.jsonc` sengaja **tanpa** blok `previews`: Worker ini assets-only tanpa
binding, jadi tidak ada yang perlu ditimpa. (Blok `previews` di Wrangler hanya untuk
binding/`vars`; `enabled`/`preview_urls` bukan key yang valid dan ditolak
`wrangler deploy --dry-run`.)

Model branch yang dipakai:

| Branch | Tujuan | Domain |
|---|---|---|
| `main` | produksi | `danarwasis.my.id`, `www.danarwasis.my.id` |
| selain `main` | preview/staging | URL preview Cloudflare (`https://<version-prefix>-danarwasis.<subdomain>.workers.dev`) |

Langkah di dashboard (sekali saja):

1. Workers & Pages → `danarwasis` → Settings → Build → hubungkan repo GitHub,
   production branch `main`, build command `npm run build`, output `dist`.
2. Settings → Build → aktifkan preview/non-production branch builds bila ingin
   setiap branch menghasilkan URL preview.
3. Domains → Add Domain → `danarwasis.my.id` dan `www` untuk produksi.
4. Untuk staging dengan nama sendiri (`staging-danarwasis.my.id`): Add Domain →
   pilih **Preview**; Cloudflare membuat wildcard DNS + sertifikat. Lindungi dengan
   Cloudflare Access agar tidak diindeks/diakses publik.
5. `npx wrangler preview` (open beta) tersedia untuk membuat Preview deployment dari
   workstation, tetapi **butuh kredensial Cloudflare** — tidak dipakai di mesin ini.

Catatan: Preview tidak mewarisi setting produksi. Preview berbasis Git integration
selalu di-build dari commit branch tersebut, jadi hasilnya sama dengan build lokal.

## Cutover DNS (setelah Phase 2 tervalidasi di `*.workers.dev`)

| Record | Sekarang (Netlify) | Setelah cutover |
|---|---|---|
| `danarwasis.my.id` A | `75.2.60.5` (DNS only) | dihapus, diganti Worker custom domain / route |
| `www` CNAME | `danarwasis.netlify.app` | Worker custom domain |

Rollback cutover (TTL saat ini 70–224 detik): kembalikan A `75.2.60.5` dan
CNAME `www` → `danarwasis.netlify.app`. Jangan hapus site Netlify sampai
cutover stabil minimal 7 hari.

## Catatan / known issues

- `src/pages/privacy.md` sudah diperbarui untuk Cloudflare Workers + DNS Cloudflare,
  tanpa cookie, tanpa analitik (PostHog dihapus).
- Selama Phase 1, `astro build` tetap membutuhkan Notion (blog diambil saat build);
  `astro check` tidak.
- Author RSS sudah diganti dari nama penulis template ke pemilik situs
  (`<author>Zwinkle</author>` per item).
- `drafts/diterima-di-pti-ums.md` sudah dipublikasikan sebagai
  `src/content/blog/diterima-di-pti-ums.md` dan file draftnya dihapus.
- Tautan internal blog memakai trailing slash (`/blog/<slug>/`) supaya tidak ada
  hop 307 dari `auto-trailing-slash`.
- Build lokal **wajib** Node >= 22.23.4 (nvm, lihat Phase 4). Perintah build di
  Workers Builds harus `npm run build` (bukan `bun run build`) karena lockfile
  yang dipakai sekarang `package-lock.json`.
- Mengubah `src/styles/prose-page.css` saat `npm run dev` perlu restart dev
  server, karena file itu dibaca sebagai `preflights` di `unocss.config.ts`.
- Menambah ikon baru lewat CMS saat `npm run dev` juga perlu restart dev server
  (safelist ikon dihitung saat config dimuat). Build produksi tidak terpengaruh.
- `/portfolio/` dan `/projects/` sebelumnya memakai `min-h-screen`, sehingga
  footer terdorong ke bawah viewport saat konten pendek (beda dengan `/blog/`).
  Pembungkus itu dihapus agar footer selalu menempel konten seperti di blog.
