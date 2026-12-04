import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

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
		date: z.coerce.date(),
		/** Tanggal revisi terakhir (opsional, hanya informatif). */
		updated: z.coerce.date().optional(),
		tags: z.array(z.string()).default([]),
		/** Path gambar cover, mis. /images/blog/slug/cover.jpg (opsional). */
		thumbnail: z.string().optional(),
		/** Kredit gambar cover. */
		credit: z.string().optional(),
		/** true = tidak ikut di-build/di-list (untuk draf). */
		draft: z.boolean().default(false),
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
		tags: z.array(z.string()).default([]),
		/** Ringkasan satu-dua baris untuk kartu di halaman daftar. */
		brief: z.string(),
		/** Teknologi/perangkat yang dipakai. */
		stack: z.string(),
		draft: z.boolean().default(false),
	}),
});

export const collections = { blog, caseStudies };
