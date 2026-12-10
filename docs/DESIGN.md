# Design System & UI Standardization

> Verified against the existing `frontend/` codebase. This document is the source of
> truth for how UI should look and be built. When adding or editing UI, match these
> patterns exactly. Do not introduce new styling systems, fonts, or color tokens.
> Language rules (JavaScript/JSX only, no TypeScript) live in `FRONTEND_STANDARDS.md`.

## 1. Styling stack (use what exists)
- **Tailwind CSS v4** via `@tailwindcss/vite`. CSS-first config — there is **no**
  `tailwind.config.js`. Theme tokens are declared in `frontend/src/index.css`
  (`@theme inline`, `@custom-variant dark`, `:root`, `.dark`).
- **shadcn/ui** (`components.json`): style `new-york`, base color `neutral`,
  `cssVariables: true`, `tsx: false`. Primitives live in `src/components/ui/*.jsx`.
- **class-variance-authority (cva)** for component variants (see `button.jsx`,
  `badge.jsx`).
- **`cn()`** = `twMerge(clsx(...))` from `@/lib/utils`. Always compose classes with
  `cn()` so Tailwind conflicts resolve correctly.
- **Icons**: `lucide-react` (use `size` prop) and `react-icons` (use `className`
  like `w-6 h-6`). Do not add new icon libraries.
- **Animation**: CSS keyframes in `index.css` (`animate-fadeIn`,
  `marquee-track`, `animate-bounce-slow`) and `framer-motion` for complex
  transitions. Keep durations in the 200–400ms range.
- **Toasts**: `sonner` via `@/components/ui/sonner` (`toast.success/error`).
- **Skeletons**: `react-loading-skeleton` (storefront) and `@/components/ui/skeleton`
  (admin).

## 2. Fonts
- Single family: **Jost** (weights 300, 400, 500, 600, 700), self-hosted woff2 in
  `public/fonts/`, `font-display: swap`, declared in `src/assets/fonts.css`.
- Applied globally in `index.css` `@layer base { * { font-family: 'Jost', sans-serif } }`.
- Do not add other font families. Headings use the same Jost family with heavier
  weights (see typography scale).

## 3. Color system (two layers — do not conflate them)

### 3a. Semantic tokens (shadcn, oklch, in `index.css`)
Used by all `components/ui` primitives. Reference by Tailwind token name, never by
raw hex:
`background, foreground, card, card-foreground, popover, popover-foreground,
primary, primary-foreground, secondary, secondary-foreground, muted,
muted-foreground, accent, accent-foreground, destructive, destructive-foreground,
border, input, ring` plus `sidebar-*`.
- Light theme is default. `.dark` overrides exist but **dark mode is not wired**
  (no ThemeProvider/`useTheme`); build for light, keep `dark:` variants only where
  primitives already include them.
- Opacity modifiers are idiomatic: `bg-primary/90`, `border-primary/15`,
  `bg-muted/30`, `ring-ring/50`.

### 3b. Brand colors (runtime, CSS variables)
Admin-configurable brand palette, set at runtime from `GET /colors` via
`ColorStore` and applied to `document.documentElement` in `App.jsx`:
- `--primaryColor` — main brand color (buttons, top bar, active states)
- `--secondaryColor` — secondary brand color (footer background, accents)
- `--tertiaryColor` — highlight / accent
- `--accentColor` — text/icon color on dark/brand backgrounds

Use the provided utility classes instead of raw values:
`primaryBgColor`, `secondaryBgColor`, `tertiaryBgColor`, `accentBgColor`,
`primaryTextColor`, `secondaryTextColor`, `tertiaryTextColor`, `accentTextColor`,
`hover:*TextColor`, `primaryBorderColor`, `primaryRingColor`, `primaryAccentColor`.
- Defaults when API unavailable (`ColorUpdater.jsx`): primary `#00395d`,
  secondary `#000000`, accent `#ffffff`, tertiary `#b6d7a8`.
- Never hardcode brand hex in components — use the utility classes so admin color
  changes propagate.

### 3c. Status colors
Semantic status uses Tailwind palette with paired light/dark:
success = `green`, warning = `amber`, info = `blue`, error/destructive = `red`,
neutral = `gray`/`muted`. Follow the `alert.jsx` / `OrderStats.jsx` pattern
(`bg-*-50 text-*-800 border-*-200` + `dark:` counterparts).

## 4. Radius & elevation
- `--radius: 0.625rem` (10px). Derived: `sm = radius-4`, `md = radius-2`,
  `lg = radius`, `xl = radius+4`.
- Convention: **Cards → `rounded-xl`**, **buttons/inputs/selects → `rounded-md`**,
  **badges/chips/avatars → `rounded-full`**, drawers/menus → `rounded-lg`.
- Elevation: `shadow-xs` (inputs/buttons), `shadow` (cards), `shadow-md`/`shadow-lg`
  (menus, sticky header), `shadow-xl` (dropdowns). Borders use `border`/`border-border`.

## 5. Typography scale (`@/components/ui/typography`)
Use `Typography` with `variant` instead of ad-hoc heading classes.

| variant | classes |
|---|---|
| h1 | `text-4xl font-extrabold tracking-tight lg:text-5xl` |
| h2 | `text-3xl font-semibold tracking-tight` |
| h3 | `text-2xl font-semibold tracking-tight` |
| h4 | `text-xl font-semibold tracking-tight` |
| h5 | `text-lg font-semibold tracking-tight` |
| h6 | `text-base font-semibold tracking-tight` |
| subtitle1 | `text-base text-muted-foreground` |
| subtitle2 | `text-sm text-muted-foreground` |
| body1 | `text-base` |
| body2 | `text-sm` |
| caption | `text-xs text-muted-foreground` |
| overline | `text-xs uppercase tracking-wider text-muted-foreground` |

`color` prop: `primary | secondary | error | textSecondary`. `align`: `center | right`.

## 6. Core components (do not restyle; extend via `className`)
- **Button** variants: `default` (bg-primary), `destructive`, `outline`, `secondary`,
  `ghost`, `link`. Sizes: `default` (h-9), `xs` (h-6), `sm` (h-8), `lg` (h-10),
  `icon`/`icon-sm`/`icon-lg`/`icon-xs`. Base: `rounded-md text-sm font-medium`,
  `focus-visible:ring-[3px] ring-ring/50`, `disabled:opacity-50`.
- **Card** (`rounded-xl bg-card shadow py-6 gap-6`): `CardHeader` (px-6),
  `CardTitle` (`font-semibold leading-none`), `CardDescription`
  (`text-sm text-muted-foreground`), `CardContent` (px-6), `CardFooter`.
- **Badge** (`rounded-full text-xs font-medium`): `default | secondary |
  destructive | outline | ghost | link`.
- **Input / Textarea / Select**: `h-9 rounded-md border-input`, `text-base md:text-sm`,
  `focus-visible:ring-[3px] ring-ring/50`, `aria-invalid:border-destructive`.
- **Dialog / Drawer / Popover / Tooltip / Accordion / Switch / Checkbox / Avatar /
  Separator / Skeleton / Sonner** — reuse as-is.

## 7. Layout & spacing
- **Container**: storefront content uses `xl:container xl:mx-auto` with `px-3`/`p-3`
  or `px-6 py-5`. Do not invent new max-width wrappers.
- **Spacing**: Tailwind v4 dynamic scale — arbitrary numeric utilities work
  (`w-65`, `w-30`, `w-15`, `p-70`) via the `--spacing` multiplier. Prefer the
  standard scale (`gap-3`, `p-4`, `space-y-4`) and only use large numerics to match
  existing layout (e.g. admin sidebar `w-65`, `lg:ml-65`).
- **Storefront `Layout`**: `flex flex-col min-h-screen` → `MarqueeModern` →
  `FreeDeliveryBar` → `Headers` → `main flex-grow` → `WhatsAppButton` (floating) →
  `Footer` (`secondaryBgColor accentTextColor`).
- **User area `UserLayout`**: `xl:container` grid with `UserMenu` sidebar
  (`w-[350px] hidden lg:block`) + mobile slide-in drawer.
- **Admin `LayoutAdmin`**: `min-h-screen bg-muted/30`; fixed left sidebar
  `w-65 primaryBgColor accentTextColor`; content `lg:ml-65`; sticky `Breadcrumb`;
  `main p-2 lg:p-2`; footer `primaryBgColor`.
- **Admin page pattern**: `SectionHeader` (border-b, centered, `text-xl font-bold`)
  title + `Card`(s) for content + right-aligned `Button` action row. Gate with
  `RequirePermission`.

## 8. Breakpoints
Default Tailwind: `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`.
Standard responsive moves: `grid-cols-2 md:grid-cols-4`, `hidden lg:block`,
`lg:hidden` for mobile-only controls. Content is centered at `xl`.

## 9. Interaction & state rules
- Every interactive element needs a visible focus state (`focus-visible:ring-*`) and
  an accessible label (`aria-label`) when icon-only.
- Buttons show loading/disabled state during async work (`disabled:opacity-50`,
  spinner icon `animate-spin`); prevent double submission.
- Provide loading (skeleton), empty, error, and success states for data views.
- Transitions: `transition-colors` / `transition-all` ~300ms; hover states use
  opacity or `/90` token modifiers, not new colors.
- Respect reduced motion where framer-motion is used.

## 10. Standardization checklist for agents
- [ ] Reused existing `components/ui` primitives (no new button/card/input).
- [ ] Colors via semantic tokens or brand utility classes — no raw hex for brand.
- [ ] `Typography` variants for text; Jost only.
- [ ] `cn()` for class composition; no conflicting Tailwind classes.
- [ ] `rounded-xl` cards, `rounded-md` controls, `rounded-full` badges.
- [ ] Responsive with standard breakpoints; `xl:container` for page width.
- [ ] Focus, aria-label, disabled/loading, empty/error states present.
- [ ] No new styling system, icon set, or font introduced.