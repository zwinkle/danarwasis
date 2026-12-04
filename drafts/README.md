# Drafts — Plain Text ke Blog

Tulis ide blog dalam format plain text di folder ini. Ketika sudah siap diparafrase:

1. Tulis draft di file `.txt` (contoh: `debugging-bgp-flap.txt`)
2. Bilang ke Hermes: "parafrase draft debugging-bgp-flap"
3. Hermes akan membaca draft-mu dan menghasilkan versi blog yang lebih
   terstruktur, mengalir, dan menarik dibaca
4. Simpan hasilnya sebagai `src/content/blog/<slug>.md` (atau lewat Pages CMS),
   commit, lalu Cloudflare Workers Builds mem-publish otomatis

## Format draft

Tulis bebas. Nggak perlu grammar bagus, nggak perlu struktur. Cukup:

```
Judul: Kenapa network lo lambat padahal bandwidth gede
Tags: networking, troubleshooting, tcp

Jadi kemarin gw ada issue di kampus, user ngeluh internet lambat
padahal speedtest 100Mbps. Ternyata setelah gw cek, masalahnya
di MTU mismatch antara router core sama firewall...

Solusinya gw adjust MTU di interface WAN, langsung beres.
```

## Tips

- Tulis seakan-akan lo cerita ke temen — natural, nggak perlu formal
- Semakin detail konteks teknis, semakin bagus hasil parafrasenya
- Satu file = satu blog post
- Nama file bebas, nggak ngaruh ke slug blog
