# SkillForge design system

The single source of truth is the token block at the top of `src/app/globals.css`
(`--sf-*`, `--bg-*`, `--text-*`). Components use those variables (and the utility
classes built on them); new colours or font sizes are added there first.

## Direction

Editorial paper-and-ink for a campus collaboration board: warm off-white canvas,
near-black ink, one terracotta accent. Data-dense app screens favour alignment,
tabular numerals and quiet chrome over decoration.

- Mood: warm, grounded, purposeful.
- Accent: terracotta (`--sf-action` / `--sf-action-bg` for fills, `--sf-action-text`
  for links on surfaces).
- Themes: light and dark, driven by the `dark` class on `<html>`.

## Colour tokens (checked for WCAG AA text contrast)

| Role | Light | Dark | Notes |
| --- | --- | --- | --- |
| Canvas | `--sf-canvas` | `--sf-canvas` | Warm paper / warm charcoal |
| Primary action fill | `#c23d1d` (`--sf-action-bg`) | `#c74020` (`--sf-action-bg`) | Pairs with `--sf-on-action: #ffffff`, >= 4.5:1 |
| Action hover | `#a8341a` | `#b0361a` | |
| Accent text / links | `#c23d1d` (`--sf-action-text`) | `#ff6b47` (`--sf-action-text`) | >= 4.5:1 on canvas |
| Action subtle wash | `#fdf0eb` | `#2a1a17` | Badges and pills |
| Primary text | `#171716` | `#efe9de` | |
| Secondary text | `#575652` | `#aaa398` | |
| Quiet / muted text | `#6d6b64` | `#8a847a` | >= 4.5:1 at 12px |

Rules:
- Never put white text on `--sf-action` (the bright dark-mode terracotta `#ff6b47`);
  fill buttons with `--sf-action-bg` and `--sf-on-action`.
- Use `--sf-action-text` for accent links and inline accent text.
- State is never conveyed by colour alone; pair it with text or an icon.

## Typography

Loaded with `next/font` in `src/app/layout.tsx`:

- Display: **Bricolage Grotesque** (`--font-display`) for headings and hero copy.
- Text: **Plus Jakarta Sans** (`--font-sans`) for body and UI.
- Mono: **JetBrains Mono** (`--font-mono`) for code and identifiers.

Scale (CSS variables in `globals.css`): `--text-xs` 0.75rem, `--text-sm` 0.875rem,
`--text-base` 1rem, `--text-lg` 1.125rem, `--text-xl` 1.25rem, `--text-2xl` 1.5rem,
with `clamp()` for display headings. Body copy sits at 1.5 line height and 60-75
characters per line; use `tabular-nums` for figures.

## Spacing, radii, shadows

- Spacing follows a 4/8 px scale; touch targets are at least 44 px.
- Radii: small (6px controls) and card/panel radius from the shared utility classes.
- Shadows: two levels only — resting card and lifted/overlay panel — both defined
  as utility classes in `globals.css`.

## States and motion

- Every interactive control has hover, focus-visible (visible ring, never removed
  without a replacement), active and disabled states.
- Every data view has loading skeletons, an empty state with a next step, and an
  error state with retry.
- Motion: 120-240 ms for feedback, 240-400 ms for layout; transform and opacity
  only; `prefers-reduced-motion` disables non-essential motion.
- The intro splash plays at most once per browser session and is skipped on
  repeat loads and authenticated routes.

## Accessibility baseline

- Target: WCAG 2.2 AA. Semantic landmarks (`header`, `nav`, `main`, `footer`),
  labelled navigation regions, keyboard-operable menus and modals (focus trap,
  Escape to close, focus returned on close).
- Copy is localized in English and Indonesian. Shared chrome reads its labels
  from the typed dictionary at `src/lib/i18n/` via `useDictionary()`.
