# Zwinkle - Personal Blog & Portfolio

Simple and clean blog/portfolio website built with <a href="https://astro.build/" target="_blank">Astro</a> and <a href="https://(https://unocss.dev/)" target="_blank">UnoCSS</a>.

Visit [danarwasis.my.id](https://danarwasis.my.id) for live preview. Situs di-deploy sebagai
static assets di Cloudflare Workers (tanpa SSR/edge function).

## Credits

Situs ini adalah **fork** dari [xirf/xirf-portofolio](https://github.com/xirf/xirf-portofolio)
karya **Andika N.P.** ([@xirf](https://github.com/xirf)), lisensi MIT
(`Copyright (c) 2024 Andika N.P.`). Atribusi lengkap, daftar perubahan, dan lisensi aset
pihak ketiga ada di [`CREDITS.md`](CREDITS.md). Berkas `LICENSE` dan komentar HTML di
`src/components/Footer.astro` sengaja tidak diubah.

<!-- image -->

<!-- <figure>
    <source 
        srcset="https://raw.githubusercontent.com/xirf/xirf-portofolio/main/public/images/screenshot-dark.png"
        media="(prefers-color-scheme: dark)" />
    <source 
        srcset="https://raw.githubusercontent.com/xirf/xirf-portofolio/main/public/images/screenshot-light.png"
        media="(prefers-color-scheme: light), (prefers-color-scheme: no-preference)" />
    <img
        src="https://raw.githubusercontent.com/xirf/xirf-portofolio/main/public/images/screenshot-light.png"
        alt="XIRF - Personal Blog & Portfolio" />
</figure> -->

## Installation

To run this project locally, you need to have Node.js and npm installed on your machine.

1. You can fork and clone this repository

[https://github.com/xirf/xirf-portofolio](https://github.com/xirf/xirf-portofolio)
```bash
git clone https://github.com/xirf/xirf-portofolio.git
```

2. Install the dependencies

```bash
pnpm install
# or
npm install
# or
yarn install
```

3. Run the development server

```bash
pnpm dev
# or
npm run dev
# or
yarn dev
```

4. Open your browser and navigate to `http://localhost:4321`
5. Edit and deploy your changes!

If you wanna modify this project you can follow the [Astro documentation](https://docs.astro.build/getting-started) and [UnoCSS documentation](https://unocss.dev/guide/).

## Menulis konten

Semua konten berasal dari file di repo ini — tidak ada database eksternal dan
tidak ada secret yang dibutuhkan untuk build.

| Konten | Lokasi |
|---|---|
| Artikel blog | `src/content/blog/<slug>.md` (nama file = URL `/blog/<slug>/`) |
| Case study portfolio | `src/content/caseStudies/<slug>.md` |
| Daftar proyek | `src/data/projects.yml` |
| Gambar/cover | `public/images/...` |

Contoh frontmatter artikel:

```yaml
---
title: "Judul artikel"
description: "Ringkasan 1-2 baris untuk meta description dan RSS."
date: 2024-08-17
tags:
  - networking
# thumbnail: /images/blog/<slug>/cover.jpg   # opsional
draft: false
---

Isi artikel dalam Markdown.
```

Mengedit lewat CMS visual: hubungkan repo ini di [Pages CMS](https://app.pagescms.org)
(konfigurasi ada di `.pages.yml`). Setiap penyimpanan menjadi commit, lalu build
otomatis berjalan. Detail alur migrasi ada di [`docs/migrasi-cloudflare.md`](docs/migrasi-cloudflare.md).

## Contributing & Forking

This repo is free to use and modify. If you want to use this repo as a template, you can fork it and modify it to your liking. If you want to contribute, you can fork it and make a pull request.

## License

> [!IMPORTANT]
> This repository is highly inspired by [antfu.me](https://antfu.me) by [Anthony Fu](https://github.com/antfu). The original project's repository is available at [this link](https://github.com/antfu/antfu.me) and is distributed under the MIT License. Likewise, this repository will also be distributed under the MIT License.
>
> Please note that this repository is not a fork, but a port from VitePress to Astro.

All content in the `src/content/blog` and some in `public` directory is licensed under the [Creative Commons Attribution 4.0 International License](https://creativecommons.org/licenses/by/4.0/).

External media such as images and video links included in this repository are not covered by the License and remain the property of their respective owners. Please ensure you have the appropriate permissions to use any such media.
