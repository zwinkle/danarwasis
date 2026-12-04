import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
// Astro 7: re-export `z` dari "astro:content" sudah deprecated.
import { z } from "astro/zod";

/**
 * Toleransi input dari editor non-teknis (Pages CMS / editor YAML):
 * field opsional bisa tersimpan sebagai `null` atau string kosong, bukan
 * dihilangkan. Tanpa normalisasi ini, `astro check` gagal hanya karena satu
 * field kosong — bukan karena isi artikel salah.
 */
const optionalText = z
	.string()
	.nullish()
	.transform((value) => (value && value.trim() !== "" ? value.trim() : undefined));

const optionalDate = z
	.union([z.string(), z.date()])
	.nullish()
	.transform((value) => {
		if (value instanceof Date) return value;
		if (!value || value.trim() === "") return undefined;
		const parsed = new Date(value);
		return Number.isNaN(parsed.valueOf()) ? undefined : parsed;
	});

const requiredDate = z.union([z.string(), z.date()]).transform((value, ctx) => {
	const parsed = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(parsed.valueOf())) {
		ctx.addIssue({ code: "custom", message: `Tanggal tidak valid: ${String(value)}` });
		return z.NEVER;
	}
	return parsed;
});

const tagList = z
	.array(z.string())
	.nullish()
	.transform((tags) => (tags ?? []).map((tag) => tag.trim()).filter(Boolean));

/**
 * Blog berbasis file Markdown di `src/content/blog/*.md`.
 * Frontmatter divalidasi saat `astro build`/`astro check`, jadi salah tulis
 * field akan gagal build, bukan diam-diam menghasilkan halaman rusak.
 * `id` collection = nama file tanpa `.md` → dipakai sebagai slug URL.
 */
const blog = defineCollection({
	loader: glob({ base: "./src/content/blog", pattern: "**/*.md" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		/** Tanggal terbit, format YAML: 2022-09-05 */
		date: requiredDate,
		/** Tanggal revisi terakhir (opsional, hanya informatif). */
		updated: optionalDate,
		tags: tagList,
		/** Path gambar cover, mis. /images/blog/slug/cover.jpg (opsional). */
		thumbnail: optionalText,
		/** Kredit gambar cover. */
		credit: optionalText,
		/** true = tidak ikut di-build/di-list (untuk draf). */
		draft: z
			.boolean()
			.nullish()
			.transform((value) => value ?? false),
	}),
});

/**
 * Case study portfolio di `src/content/caseStudies/*.md`.
 * Satu sumber data: dipakai oleh daftar `/portfolio/` dan halaman detailnya.
 */
const caseStudies = defineCollection({
	loader: glob({ base: "./src/content/caseStudies", pattern: "**/*.md" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		/** Periode proyek, format bebas: "2024-08" */
		date: z.string(),
		tags: tagList,
		/** Ringkasan satu-dua baris untuk kartu di halaman daftar. */
		brief: z.string(),
		/** Teknologi/perangkat yang dipakai. */
		stack: z.string(),
		draft: z
			.boolean()
			.nullish()
			.transform((value) => value ?? false),
	}),
});

/**
 * Teks halaman beranda di `src/content/home/beranda.md`.
 * Frontmatter = bagian terstruktur (nama, sapaan, tombol sosial), body Markdown
 * = paragraf bebas yang tampil di tengah halaman. Diedit lewat Pages CMS.
 */
const home = defineCollection({
	loader: glob({ base: "./src/content/home", pattern: "**/*.md" }),
	schema: z.object({
		name: z.string(),
		alias: optionalText,
		greeting: z.string(),
		role: z.string(),
		socialLabel: optionalText,
		/** Judul/deskripsi untuk <title>, Open Graph, dan meta description. */
		seoTitle: optionalText,
		seoDescription: optionalText,
		socials: z
			.array(
				z.object({
					name: z.string(),
					link: z.string(),
					icon: z.string(),
				}),
			)
			.nullish()
			.transform((list) => list ?? []),
	}),
});

export const collections = { blog, caseStudies, home };
