# Theme Specification (Extracted from `https://www.school4geeks.com/`)

Extracted directly via Chrome DevTools (`getComputedStyle`, stylesheet inspection, and viewport/full-page captures) on 12 Dec 2026.

---

## 1. Typography & Font Loading

### Font Sources on Reference Site
The reference site self-hosts three free open-source Google Fonts families via `next/font` `.woff2` files (no proprietary fonts):
- **Inter** (`100 900`, latin + cyrillic): `/_next/static/media/586e57b3d60ee73a-s.p.woff2`, `cf0b9ca3797ca3ed-s.p.woff2`
- **Archivo** (`100 900`, variable `font-stretch: 62% 125%`, latin): `/_next/static/media/c214ffb7f5362987-s.p.woff2`
- **JetBrains Mono** (`100 800`, latin + latin-ext): `/_next/static/media/bb3ef058b751a6ad-s.p.woff2`, `939c4f875ee75fbb-s.p.woff2`

### Font Loading on Our Static Site
Because our site is zero-build static files, we load the **exact same three free font families** (`Archivo` with `wdth,wght@75,700..900` & `wght@800;900`, `Inter` `wght@400;500;600;700`, and `JetBrains Mono` `wght@400;600;700`) from **Google Fonts** (`https://fonts.googleapis.com` / `https://fonts.gstatic.com`), with system font stacks as fallbacks (`ui-sans-serif, system-ui, sans-serif` and `ui-monospace, SFMono-Regular, monospace`). No proprietary font substitutions were needed.

### Measured Type Tokens
Root `html` font-size: `15px` below `1024px`, `14px` at `>=1024px` (`line-height: 1.5`, `-webkit-font-smoothing: antialiased`).

| Element | `font-family` | `font-size` | `font-weight` | `line-height` | `letter-spacing` | Additional Rules |
|---|---|---|---|---|---|---|
| `body` | `"Inter", ui-sans-serif, system-ui, sans-serif` | `15px` (mobile) / `14px` (desktop `>=1024px`) | `400` | `1.5` (`22.5px` / `21px`) | `normal` (`0em`) | Body copy `text-muted` or `text-ink` |
| `h1` (`.headline`) | `"Archivo", "Inter", ui-sans-serif, sans-serif` | `clamp(2.6rem, 11vw, 3.6rem)` (`~41.3px` at 375px); `clamp(3.4rem, 6vw, 5.4rem)` (`~75.6px` at 1280px) | `900` | `0.9` (`37.1px` / `68.0px`) | `-0.03em` (`-1.24px` / `-2.27px`) | `font-stretch: 75%`; `font-variation-settings: "wdth" 75`; `word-spacing: 0.12em`; `text-transform: uppercase` |
| `h2` (`.headline`) | `"Archivo", "Inter", ui-sans-serif, sans-serif` | `1.875rem` (`26.25px` at 1280px, `28.1px` at 375px) / `1.5rem` (`21px`–`22.5px`) | `900` | `0.9`–`1.0` | `-0.03em` | Same condensed uppercase `.headline` treatment |
| Eyebrow (`.eyebrow`) | `"JetBrains Mono", ui-monospace, SFMono-Regular, monospace` | `11px` | `400` (`700` inside status pills) | `1.5` (`16.5px`) | `0.12em` (`1.32px`) | `text-transform: uppercase`; `color: var(--muted)` |
| Primary / Secondary Buttons | `"Inter", ui-sans-serif, system-ui, sans-serif` | `14px` (nav/CTA) / `0.875rem` (`12.25px`–`13.1px`) | `700` | `1.4`–`1.5` | `0em` | Pill shape (`border-radius: 9999px`) |
| Monospace / Pills / `<kbd>` | `"JetBrains Mono", ui-monospace, SFMono-Regular, monospace` | `11px` (status pills) / `0.75rem` (`10.5px`–`11.25px` `<kbd>` & `01` indices) | `700` (pills) / `400`–`600` (`<kbd>`) | `1.33`–`1.5` | `0.05em` (`0.55px`) | Tabular numerals (`font-variant-numeric: tabular-nums`) |

---

## 2. CSS Custom Properties (`:root` Light & `.dark` Dark)

The reference site defaults to **dark mode** (`.dark` class on `<html>` unless `localStorage` stores `'light'`) and supports a **light mode** (`:root` without `.dark`).

*(Note on `<meta name="theme-color">`: the reference declares `<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0f1115">` and `<meta name="theme-color" media="(prefers-color-scheme: light)" content="#f9efcc">`, while the actual CSS `--bg` token in `.dark` is `#151412`. We match the CSS `--bg` tokens `#151412` and `#f9efcc` and update `meta[name="theme-color"]` dynamically on theme toggle.)*

### Dark Theme (`.dark` — Default)
```css
--bg: #151412;
--surface: #1c1b19;
--surface-2: #252320;
--line: #2e2c28;
--edge: #ebe7de;
--shadow: #8f8a80;
--ink: #ebe7de;
--muted: #9f998d;
--brand: #b3d65f;
--brand-ink: #161612;
--link: #b8da6a;
--nav-active: #f5f2ea1f;
--nav-active-ink: #ece8df;
--zap: #b3d65f;
--ok: #6bc798;
--bad: #dd7468;
--hot: #f0a466;
--tile-border: #2e2c28;
--tile-border-hover: #4d4943;
--card-shadow: inset 0 1px 0 #ffffff0a, 0 8px 24px -14px #0009;
--card-shadow-hover: inset 0 1px 0 #ffffff0f, 0 18px 40px -16px #000000bf;
```

### Light Theme (`:root`)
```css
--bg: #f9efcc;
--surface: #fdf7e3;
--surface-2: #f2e6c0;
--line: #e2d4a6;
--edge: #2b2a27;
--shadow: #3a3833;
--ink: #2b2a27;
--muted: #69624d;
--brand: #c2e67a;
--brand-ink: #161612;
--link: #3f6212;
--nav-active: #2b2a271a;
--nav-active-ink: #2b2a27;
--zap: #c2e67a;
--ok: #12804a;
--bad: #c2392b;
--hot: #c2541c;
--tile-border: #2b2a27;
--tile-border-hover: #000000;
--card-shadow: 0 1px 2px #3c32140d, 0 6px 20px -10px #3c321424;
--card-shadow-hover: 0 2px 4px #3c32140f, 0 16px 36px -14px #3c32143d;
```

### Category Accent Palette (used for subtle trust-point icon badges if desired)
| Token | Dark | Light |
|---|---|---|
| `--c-images` | `#cf9a6c` | `#f4b07a` |
| `--c-data` | `#7fa5cc` | `#94c3ec` |
| `--c-text` | `#7fb89c` | `#8bd2b1` |
| `--c-utilities` | `#a2bd7c` | `#b3d784` |
| `--c-developer` | `#a399cf` | `#b8abeb` |

### Hover & Interactive States
- `.btn-ink` (primary action): inverted `--ink` background (`#ebe7de` dark / `#2b2a27` light) with `--bg` text (`#151412` dark / `#f9efcc` light); hover lifts `-1px` or shifts opacity/surface cleanly.
- Brand accent button / progress fill: `--brand` (`#b3d65f` dark / `#c2e67a` light) with `--brand-ink` (`#161612`) text, hover brightens to `--link` / `#c2e67a`.
- Secondary surface buttons / pills: `--surface` background (`#1c1b19` dark / `#fdf7e3` light), `1px solid var(--line)` (or `var(--tile-border)`), hover `--surface-2` (`#252320` dark / `#f2e6c0` light) and border `--tile-border-hover`.

---

## 3. Radii, Borders, Shadows & Spacing Scale

### Border Radii & Borders
- **Buttons & Status Pills**: `9999px` (`rounded-full`), `1px solid var(--tile-border)` or `1px solid var(--line)`.
- **Theme Toggle Button**: `35px × 35px` circle (`border-radius: 999px`, `1px solid var(--tile-border)`, `background: var(--surface)`, `box-shadow: 0 1px 2px #3c32140d`).
- **Cards (`.brut`)**: `16px` (`1rem`), `1px solid var(--tile-border)`, `box-shadow: var(--card-shadow)`.
- **Inputs & Quick Chips**: `0.75rem` (`10.5px`–`12px`) for input boxes; `0.5rem` (`7px`–`8px`) for compact inner rows and share buttons.
- **Dashed Dropzone / QR frame**: `10.5px`, `1.5px dashed` border (`var(--line)` / `color-mix(in oklab, var(--ink) 22%, transparent)`).

### Spacing Scale & Layout
- Base unit: `--spacing: 0.25rem` (`3.5px` desktop / `3.75px` mobile).
- Reference page is fluid (`w-full` with sidebar rail); our fundraiser adapts the single-column reading layout at `max-width: 680px` centered with `16px`–`24px` horizontal padding (`px-4 sm:px-6`) and generous vertical rhythm (`40px`–`56px` between sections, matching `.space-y-14` = `49px`).

---

## 4. Component Patterns Observed

1. **Two-Line Headline (`h1.headline`)**:
   - Condensed uppercase `Archivo` (`wdth` 75, weight `900`, `line-height: 0.9`, `letter-spacing: -0.03em`).
   - Line 1 in `var(--ink)` (`#ebe7de` dark / `#2b2a27` light).
   - Line 2 in `var(--link)` (`#b8da6a` dark / `#3f6212` light).
2. **Eyebrow Labels (`// ...`)**:
   - `JetBrains Mono`, `11px`, `uppercase`, `letter-spacing: 0.12em`, `color: var(--muted)` (e.g., `// HOW IT WORKS` -> `// my first frame`).
3. **Numbered Items (`01`, `02`, ...)**:
   - Monospace two-digit index (`01`, `02`) in `var(--muted)` paired with crisp `Inter` label on the left and right-aligned tabular rupee amount (`font-variant-numeric: tabular-nums`), separated by `1px solid var(--line)` hairline dividers.
4. **Pills / Chips & `<kbd>` Hints**:
   - `rounded-full` (`9999px`) `1px solid var(--line)` pills on `--surface` (`#1c1b19` / `#fdf7e3`), active state uses `--ink` / `--brand` contrast.
   - `<kbd>` hints use `JetBrains Mono`, `0.75rem`, `1px solid var(--line)`, `border-radius: 4px`, `padding: 2px 6px`.
   - Footer "Made in India" pill uses `.eyebrow` (`JetBrains Mono`, `11px`, `font-weight: 700`, `rounded-full`, `border: 1px solid var(--line)`, `background: var(--surface)`).
5. **Trust Points Row**:
   - Clean horizontal grid on desktop (`grid-cols-3` or stacked on mobile), each item featuring a short bold condensed/uppercase title + one concise muted line (`var(--muted)`).
6. **Share Buttons (WhatsApp, Copy)**:
   - Compact pill/rounded-lg buttons (`border-radius: 8px` or `9999px`) with `1px solid var(--line)`, `background: var(--surface)`, `font-weight: 600`, `font-size: 0.875rem`, hover `background: var(--surface-2)`.
7. **Theme Toggle**:
   - Light theme exists. Toggled via a circular `button[aria-label="Toggle dark mode"]` (sun icon in dark mode, moon icon in light mode) in the top-right header, toggling `.dark` on `<html>` and persisting in `localStorage`.

---

## 5. Reference Screenshots (`/reference/`)

- `reference/dark-1280.png` — 1280×800 viewport, dark mode
- `reference/dark-1280-full.png` — 1280px full-page, dark mode
- `reference/dark-375.png` — 375×812 viewport, dark mode
- `reference/dark-375-full.png` — 375px full-page, dark mode
- `reference/light-1280.png` — 1280×800 viewport, light mode
- `reference/light-1280-full.png` — 1280px full-page, light mode
- `reference/light-375.png` — 375×812 viewport, light mode
- `reference/light-375-full.png` — 375px full-page, light mode
