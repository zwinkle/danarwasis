import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IconifyJSON } from '@iconify-json/mynaui/index.js'
import {
    defineConfig,
    presetIcons,
    presetWind3,
    transformerVariantGroup,
} from 'unocss'
const root = fileURLToPath(new URL('.', import.meta.url))
const proseCSS = join(root, 'src/styles/prose-page.css')

/**
 * Kelas ikon yang ditulis di frontmatter Markdown (CMS) atau file data tidak
 * pernah melewati pipeline Vite, sehingga UnoCSS tidak menemukannya dan ikon
 * tampil kosong. Kumpulkan manual dari file konten/data sebagai safelist.
 * Catatan: saat `npm run dev`, menambah ikon baru di CMS perlu restart dev
 * server agar kelasnya ikut di-generate.
 */
function contentIconClasses(): string[] {
    const found = new Set<string>()
    const scan = (dir: string) => {
        let entries
        try {
            entries = readdirSync(dir, { recursive: true, withFileTypes: true })
        } catch {
            return
        }
        for (const entry of entries) {
            if (!entry.isFile() || !/\.(md|mdx|ya?ml)$/.test(entry.name)) continue
            const text = readFileSync(join(entry.parentPath, entry.name), 'utf8')
            for (const match of text.matchAll(/i-(?:myna|solar)-[a-z0-9-]+/g)) found.add(match[0])
        }
    }
    scan(join(root, 'src/content'))
    scan(join(root, 'src/data'))
    return [...found]
}

export default defineConfig({
    safelist: contentIconClasses(),
    // Gaya artikel dimuat sebagai preflight, bukan lewat `import` di layout,
    // supaya urutan CSS sama dengan sebelum upgrade: reset -> gaya artikel ->
    // utilitas -> global.css. Dengan begitu utilitas di dalam artikel (mis.
    // `font-normal`) tetap bisa menimpa gaya dasar seperti sebelumnya.
    preflights: [
        {
            getCSS: () => readFileSync(proseCSS, 'utf8'),
        },
    ],
    rules: [
        [ "text-stroke", { 'text-shadow': "var(--xclr) 2px 0px 0px, var(--xclr) 1.75517px 0.958851px 0px, var(--xclr) 1.0806px 1.68294px 0px, var(--xclr) 0.141474px 1.99499px 0px, var(--xclr) -0.832294px 1.81859px 0px, var(--xclr) -1.60229px 1.19694px 0px, var(--xclr) -1.97999px 0.28224px 0px, var(--xclr) -1.87291px -0.701566px 0px, var(--xclr) -1.30729px -1.51361px 0px, var(--xclr) -0.421592px -1.95506px 0px, var(--xclr) 0.567324px -1.91785px 0px, var(--xclr) 1.41734px -1.41108px 0px, var(--xclr) 1.92034px -0.558831px 0px; --xclr: gray;" } ],
    ],
    shortcuts: {
        "y-animate": "animate-fade-in-up animate-count-1 animate-500ms",
        "btn-normal": "bg-#8881 rounded-md p-2"
    },
    content: {
        pipeline: {
            include: [
                /\.(mdx|md|astro|html|json)($|\?)/,
                "src/content/**/*.{md.mdx}",
                "src/**/*.{yml,yaml}",
                "src/**/*.json",
            ]
        },
        filesystem: [
            "src/**/*.yaml"
        ]
    },
    theme: {
        fontFamily: {
            sans: 'Lexend, ui-sans-serif, system-ui, sans-serif',
            lexend: 'Lexend, ui-sans-serif, system-ui, sans-serif',
            mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        },
        colors: {
            "d-base": "#111215",
            "d-on-base": "rgb(156 163 175)",
            "l-base": "#eff1f5",
            "l-on-base": "#4c4f69"
        }
    },
    transformers: [
        transformerVariantGroup(),
    ],
    presets: [
        presetWind3({
            dark: "class",
        }),
        presetIcons({
            collections: {
                myna: () => import("@iconify-json/mynaui/icons.json").then((i) => i.default),
                solar: () => import("@iconify-json/solar/icons.json").then((i) => i.default as IconifyJSON),
            },
            extraProperties: {
                'display': 'inline-block',
                'fill': 'currentColor',
            },
        }),
    ],
})
