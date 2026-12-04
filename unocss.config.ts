import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { IconifyJSON } from '@iconify-json/mynaui/index.js'
import {
    defineConfig,
    presetIcons,
    presetWind3,
    transformerVariantGroup,
} from 'unocss'
const proseCSS = fileURLToPath(new URL('./src/styles/prose-page.css', import.meta.url))

export default defineConfig({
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
