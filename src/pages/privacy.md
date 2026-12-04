---
layout: '../layouts/PlainMarkdown.astro'
title: 'Privacy Policy'
description: 'Kebijakan privasi situs danarwasis.my.id: tanpa cookie, tanpa analitik, tanpa pelacakan.'
updatedDate: "Dec 4 2026"
---

# Privacy Policy
Pembaruan Terakhir 4 Desember 2026

Halaman ini menjelaskan kebijakan privasi situs web kami.

- **Teknologi Situs Web**: Situs web ini dibangun menggunakan [Astro](https://astro.build) sebagai [Static Site Generator (SSG)](https://en.wikipedia.org/wiki/Static_site_generator) dan disajikan sebagai berkas statis. Tidak ada kode yang dijalankan di server saat Anda membuka halaman. Situs web ini tidak menggunakan cookie. Kami menggunakan `localStorage`[^1] secara eksklusif untuk menyimpan pilihan tema terang/gelap di browser Anda, dan nilai itu tidak pernah dikirim ke mana pun. Tidak ada formulir, akun, atau mekanisme yang menangani data pribadi.

- **Hosting dan CDN**: Situs web ini dihosting sebagai static assets pada Cloudflare Workers dan disajikan melalui jaringan Cloudflare. Seperti penyedia infrastruktur lainnya, Cloudflare dapat mencatat alamat IP, user agent, dan metadata permintaan untuk keperluan keamanan, pencegahan penyalahgunaan, dan kepatuhan hukum. Untuk informasi lebih lanjut, silakan merujuk ke [Kebijakan Privasi Cloudflare](https://www.cloudflare.com/privacypolicy/).

- **Layanan DNS**: Kami menggunakan Cloudflare untuk server DNS[^2]. Untuk informasi lebih lanjut tentang bagaimana Cloudflare menangani data, silakan tinjau [Kebijakan Privasi](https://www.cloudflare.com/privacypolicy/) mereka.

- **Tautan Eksternal**: Semua tautan eksternal dibuka di tab baru dan dikonfigurasi agar tidak mengirimkan informasi referrer di header. Kami tidak menggunakan layanan anonimisasi, jadi Anda akan tahu persis ke mana setiap tautan akan membawa Anda. Selain itu, kami menggunakan atribut `noopener` untuk mencegah halaman baru mengakses halaman asli. Jika ada tautan eksternal yang tidak memiliki atribut `rel="external nofollow noopener noreferrer"`[^3], [beritahu kami](mailto:danarwasis@gmail.com) dan kami akan memperbaruinya segera.

- **Pelacakan Pengguna dan Analisis**: Kami tidak menerapkan pelacakan pengguna atau analisis apa pun di situs ini. Tidak ada skrip analitik, iklan, atau mekanisme pelacakan pihak ketiga yang dimuat. Situs web kami hanya dibuat untuk kepuasan pribadi, dan kami tidak tertarik untuk melacak popularitas situs. Oleh karena itu, tidak ada data yang dikumpulkan, disimpan, atau dianalisis—hanya konten untuk kesenangan membaca Anda.

- **Perubahan Kebijakan**: Jika suatu saat kami menambahkan layanan yang menangani data (misalnya analitik atau formulir kontak), halaman ini akan diperbarui lebih dulu dan tanggal pembaruan di atas akan berubah.

Jika Anda memiliki pertanyaan atau kekhawatiran tentang praktik privasi kami, silakan hubungi kami melalui [email](mailto:danarwasis@gmail.com).

<hr class="w-full bg-gray h-1px bg-opacity-25">

[^1]: MDN Web Docs: [Web Storage API & Local Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)
[^2]: Cloudflare Learning Center: [What is a DNS server?](https://www.cloudflare.com/learning/dns/what-is-a-dns-server)
[^3]: MDN Web Docs: [Link Types](https://developer.mozilla.org/en-US/docs/Web/HTML/Link_types)
