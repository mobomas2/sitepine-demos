# FarsiNest logo — web kit

Concept A «Nest Roof» + Palette 7 Royal Indigo / Silver Lavender. All SVGs minified (<10 KB), PNGs transparent + optimized, WebP q90 twins in `webp/`.

## Which file where
- **Header (light bg):** `svg/lockup-horizontal.svg` (preferred) — fallback `png/lockup-horizontal-640.png` / `webp/lockup-horizontal-640.webp` (320 CSS px @2x; 320 file = 160 CSS px @2x, 960 = 480 @2x)
- **Header/footer (dark bg):** `svg/lockup-horizontal-reversed.svg` — fallback `png/lockup-horizontal-reversed-640.png`
- **Footer / centered / login:** `svg/lockup-stacked.svg` (dark: `svg/lockup-stacked-dark.svg`)
- **Mark only (avatar, loading, watermark):** `svg/mark-color.svg`; dark bg `svg/mark-white.svg`; one-colour `svg/mark-indigo.svg`; PNG 64/128/256/512 in `png/`
- **Favicon:** `favicon.svg` + `favicon.ico` (16/32/48) + `apple-touch-icon.png` (180) + manifest `icon-192.png`, `icon-512.png`
- **Social share:** `og-image.png` 1200×630 on #F7F6FC; `og-image-dark.png` on Ink #1E1B3A (WebP twins alongside)

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:image" content="/og-image.png">
```

## Palette
| Role | Hex |
|---|---|
| Primary | #2C2868 |
| Secondary | #57509E |
| Accent (decorative only) | #8F86C9 |
| Neutral | #ECEAF6 |
| Ink (text) | #1E1B3A |
| Background | #F7F6FC |

## Clear space & minimum size
- Clear space all sides = egg-dot height ×4 (≈1/5 of mark height); nothing enters it.
- Minimum: mark alone 16 px; horizontal lockup 120 px wide; stacked lockup 72 px wide.
- Never recolor, stretch, add shadow/outline, or place color lockup on dark (use reversed).

## File sizes
| File | Size |
|---|---|
| `apple-touch-icon.png` | 5.1 KB |
| `favicon.ico` | 0.4 KB |
| `favicon.svg` | 0.6 KB |
| `icon-192.png` | 5.4 KB |
| `icon-512.png` | 15.8 KB |
| `og-image-dark.png` | 24.2 KB |
| `og-image-dark.webp` | 10.2 KB |
| `og-image.png` | 23.8 KB |
| `og-image.webp` | 12.0 KB |
| `svg/app-icon.svg` | 0.6 KB |
| `svg/lockup-horizontal-dark.svg` | 8.2 KB |
| `svg/lockup-horizontal-light.svg` | 8.2 KB |
| `svg/lockup-horizontal-reversed.svg` | 8.1 KB |
| `svg/lockup-horizontal.svg` | 8.1 KB |
| `svg/lockup-stacked-dark.svg` | 7.8 KB |
| `svg/lockup-stacked-light.svg` | 7.8 KB |
| `svg/lockup-stacked.svg` | 7.7 KB |
| `svg/mark-color.svg` | 0.5 KB |
| `svg/mark-indigo.svg` | 0.5 KB |
| `svg/mark-white.svg` | 0.5 KB |
| `png/lockup-horizontal-320.png` | 9.0 KB |
| `png/lockup-horizontal-640.png` | 18.4 KB |
| `png/lockup-horizontal-960.png` | 28.1 KB |
| `png/lockup-horizontal-reversed-320.png` | 8.9 KB |
| `png/lockup-horizontal-reversed-640.png` | 18.3 KB |
| `png/lockup-horizontal-reversed-960.png` | 27.8 KB |
| `png/lockup-stacked-320.png` | 16.6 KB |
| `png/lockup-stacked-640.png` | 34.4 KB |
| `png/lockup-stacked-960.png` | 52.7 KB |
| `png/mark-color-128.png` | 3.1 KB |
| `png/mark-color-256.png` | 6.3 KB |
| `png/mark-color-512.png` | 13.4 KB |
| `png/mark-color-64.png` | 1.6 KB |
| `png/mark-indigo-128.png` | 2.9 KB |
| `png/mark-indigo-256.png` | 6.1 KB |
| `png/mark-indigo-512.png` | 13.2 KB |
| `png/mark-indigo-64.png` | 1.5 KB |
| `png/mark-white-128.png` | 1.9 KB |
| `png/mark-white-256.png` | 4.3 KB |
| `png/mark-white-512.png` | 10.4 KB |
| `png/mark-white-64.png` | 0.9 KB |
| `webp/lockup-horizontal-320.webp` | 5.3 KB |
| `webp/lockup-horizontal-640.webp` | 11.5 KB |
| `webp/lockup-horizontal-960.webp` | 16.8 KB |
| `webp/lockup-horizontal-reversed-320.webp` | 4.8 KB |
| `webp/lockup-horizontal-reversed-640.webp` | 10.2 KB |
| `webp/lockup-horizontal-reversed-960.webp` | 15.5 KB |
| `webp/lockup-stacked-320.webp` | 10.4 KB |
| `webp/lockup-stacked-640.webp` | 21.2 KB |
| `webp/lockup-stacked-960.webp` | 30.4 KB |
| `webp/mark-color-128.webp` | 2.1 KB |
| `webp/mark-color-256.webp` | 4.1 KB |
| `webp/mark-color-512.webp` | 8.3 KB |
| `webp/mark-color-64.webp` | 1.1 KB |
| `webp/mark-indigo-128.webp` | 2.0 KB |
| `webp/mark-indigo-256.webp` | 4.1 KB |
| `webp/mark-indigo-512.webp` | 8.2 KB |
| `webp/mark-indigo-64.webp` | 1.0 KB |
| `webp/mark-white-128.webp` | 1.2 KB |
| `webp/mark-white-256.webp` | 2.5 KB |
| `webp/mark-white-512.webp` | 5.2 KB |
| `webp/mark-white-64.webp` | 0.6 KB |
