# Credits

## Template asal

Situs ini adalah **fork** dari proyek open source:

- **xirf-portofolio** — <https://github.com/xirf/xirf-portofolio>
- Penulis: **Andika N.P. ([@xirf](https://github.com/xirf))**
- Lisensi: MIT — `Copyright (c) 2024 Andika N.P.`

Struktur layout, gaya visual, dan sebagian besar komponen awal berasal dari proyek
tersebut. Teks atribusi di footer ("Dibuat oleh … menggunakan Astro, UnoCSS" beserta
komentar HTML di dalam `src/components/Footer.astro`) dipertahankan sesuai permintaan
penulis template dan tidak diubah isinya. Berkas `LICENSE` juga tidak diubah.

Proyek asal tersebut sendiri terinspirasi oleh [antfu.me](https://antfu.me) karya
[Anthony Fu](https://github.com/antfu) (MIT).

## Perubahan pada fork ini

Dikerjakan oleh **Zwinkle** (<https://github.com/zwinkle>):

- Migrasi dari Netlify SSR ke Cloudflare Workers static assets (output statis penuh).
- Konten blog dan portofolio dipindahkan dari Notion ke Markdown/YAML di Git,
  diedit melalui Pages CMS.
- Font self-hosted (Lexend, JetBrains Mono) untuk build tanpa akses internet.
- Halaman /projects dan /portfolio dirombak menjadi data-driven (`src/data/projects.yml`,
  content collection `caseStudies`).
- Penyesuaian tema gelap/terang, halaman privasi/penafian, dan struktur media per artikel.
- PostHog dihapus: situs tidak memuat analitik pihak ketiga.

## Lisensi konten

- Kode: MIT (lihat `LICENSE`).
- Tulisan, gambar, dan konten blog: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

## Aset pihak ketiga

- Ikon: [Myna UI Icons](https://github.com/praveenjuge/mynaui-icons) dan
  [Solar Icons](https://github.com/480-Design/Solar-Icon-Set) (melalui Iconify).
- Font: [Lexend](https://github.com/googlefonts/lexend) dan
  [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (SIL Open Font License 1.1).
