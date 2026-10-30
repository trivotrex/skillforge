---
name: SkillForge
description: A clear campus operations console with a contained kinetic 3D prototype.
colors:
  campus-canvas: "#0a0f1d"
  navigation-rail: "#0a1020"
  raised-panel: "#0f172a"
  inset-panel: "#0c1427"
  lifted-slate: "#16223e"
  panel-border: "#1e2d4a"
  strong-border: "#24375b"
  field-border: "#1e2e4f"
  primary-action: "#2563eb"
  action-hover: "#3b82f6"
  action-wash: "#172554"
  sky-accent: "#38bdf8"
  sky-accent-soft: "#7dd3fc"
  main-text: "#f8fafc"
  muted-text: "#cbd5e1"
  secondary-text: "#94a3b8"
  quiet-text: "#64748b"
  prototype-canvas: "#070b14"
  prototype-glass: "#0d162a"
  prototype-border: "#22355a"
  prototype-indigo: "#4f46e5"
  pinned-shadow-ink: "#000000"
  role-match-surface: "#082f49"
  role-match-text: "#bae6fd"
  role-skill-surface: "#1e293b"
  role-skill-text: "#dbe5f2"
  role-skill-match-surface: "#0e7490"
typography:
  display:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "clamp(2.25rem, 6vw, 5.5rem)"
    fontWeight: 900
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Geist, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.4
rounded:
  control: "12px"
  panel: "16px"
  card: "24px"
  prototype-card: "32px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary-action}"
    textColor: "{colors.main-text}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
    textColor: "{colors.main-text}"
    rounded: "{rounded.control}"
  panel:
    backgroundColor: "{colors.raised-panel}"
    textColor: "{colors.main-text}"
    rounded: "{rounded.panel}"
  skill-chip:
    backgroundColor: "{colors.lifted-slate}"
    textColor: "{colors.muted-text}"
    rounded: "{rounded.control}"
    padding: "2px 6px"
  prototype-card:
    backgroundColor: "{colors.prototype-glass}"
    textColor: "{colors.main-text}"
    rounded: "{rounded.prototype-card}"
---

# Design System: SkillForge

## Overview

**Creative North Star: "The Campus Operations Console"**

SkillForge’s standard interface is a focused workspace for finding campus opportunities and forming teams. The dark navy base keeps the board, profiles, and application details legible during extended use. Blue is the action color: it marks the next step, while sky blue provides a quieter signal for links, selected navigation, and match-related emphasis. Matte blue and indigo gradients give discovery and project surfaces a stronger focal point without replacing the action color. Geist supplies a consistent, compact voice across headings, controls, and data.

The `/test-scroll` route remains a separate experimental expression: **the Specular Kinetic Exhibit**. It stages project cards as a layered deck against a near-black field, using translucent surfaces, cursor-following reflections, perspective, and scroll-driven movement. The home Bulletin Board now has one bounded exception: a featured-role deck uses a pinned, scroll-driven card stack to help students compare open roles and their skill match. Keep the full prototype atmosphere on `/test-scroll`; the home deck stays focused on role information and actions. The rest of the standard app retains matte surfaces and task-first hierarchy.

**Key Characteristics:**
- Task-first hierarchy and compact metadata in the standard app.
- Dark navy surfaces with blue actions and restrained sky-blue accents.
- Clear borders and tonal layers define app surfaces.
- Scroll cues and transitions make discovery, project review, and dashboard state changes feel connected.
- The home Bulletin Board may use a bounded pinned deck for up to five featured open roles, with a clear bypass to the full opportunity list.
- `/test-scroll` remains the full kinetic exhibit; home deck lighting and depth stay subtle and focused on the featured role card.

## Colors

The standard palette layers navy surfaces and cool slate text, with saturated blue reserved for primary actions and sky blue for secondary emphasis. The home role deck uses the documented match and skill tones for profile fit and skill chips. The prototype shifts to a near-black canvas and translucent blue-indigo lighting while retaining the same general cool spectrum.

### Primary
- **Action Blue** (`{colors.primary-action}`): Main submit, create, and confirm actions.
- **Sky Signal** (`{colors.sky-accent}`): Interactive links, focus, match cues, and secondary emphasis.

### Secondary
- **Action Hover Blue** (`{colors.action-hover}`): Hover state for solid blue actions.
- **Soft Sky Signal** (`{colors.sky-accent-soft}`): Lighter accent text on dark surfaces.

### Neutral
- **Campus Canvas** (`{colors.campus-canvas}`): Standard page background.
- **Navigation Rail** (`{colors.navigation-rail}`): Persistent header and footer surface.
- **Raised Panel** (`{colors.raised-panel}`): Cards, menus, and modal surfaces.
- **Inset Panel** (`{colors.inset-panel}`): Search fields, role rows, and recessed content.
- **Lifted Slate** (`{colors.lifted-slate}`): Tags and small raised interactive surfaces.
- **Panel Border** (`{colors.panel-border}`) and **Strong Border** (`{colors.strong-border}`): Surface separation and tag outlines.
- **Field Border** (`{colors.field-border}`): Input outlines.
- **Main Text** (`{colors.main-text}`), **Muted Text** (`{colors.muted-text}`), **Secondary Text** (`{colors.secondary-text}`), and **Quiet Text** (`{colors.quiet-text}`): Primary copy, descriptions, metadata, and placeholders respectively.

### Prototype Colors
- **Prototype Canvas** (`{colors.prototype-canvas}`): The `/test-scroll` stage background.
- **Prototype Glass** (`{colors.prototype-glass}`): Deep blue translucent card surface.
- **Prototype Border** (`{colors.prototype-border}`): Cool outline around the 3D deck.
- **Prototype Indigo** (`{colors.prototype-indigo}`): Depth and lighting counterpart to sky blue.

**The Action Color Rule.** In standard app flows, use saturated blue for actionable controls. Keep sky blue for emphasis, focus, and links; keep the broader light effects on `/test-scroll`.

## Typography

**Display Font:** Geist (with Arial, sans-serif fallback)

**Body Font:** Geist (with Arial, sans-serif fallback)
**Label/Mono Font:** Geist Mono for telemetry and measured values only.

**Character:** Geist is used in a practical, weight-led hierarchy. Headlines use strong weight and slightly tight tracking; supporting text stays regular and readable. Compact labels support scanning without turning the whole interface into technical-looking monospace.

### Hierarchy
- **Display** (weight 900, responsive 36–88px, line-height 1.08): Prototype hero headline; the standard board uses a smaller 30–48px range.
- **Headline** (weight 800, 24px, line-height 1.2): Section and major card titles.
- **Title** (weight 700–800, 16–20px, line-height 1.4): Dialog titles, project titles, and navigation identity.
- **Body** (weight 400, 14px, line-height 1.6): Descriptions, instructions, and form copy.
- **Label** (weight 600–800, 10–12px, line-height 1.4): Status, category, and compact metadata.

## Layout

The standard app uses a centered responsive container, typically capped near 1152px, with 16px page gutters. Opportunity cards form a responsive grid; filters and summaries group within the same content width. The sticky top navigation anchors the application shell. A 4px spacing base appears in compact controls, with 8px, 16px, 24px, and 32px groupings used repeatedly.

The prototype uses a wider centered stage, generous vertical space, and a pinned viewport for the deck. At smaller widths, its large desktop telemetry is hidden and the hero actions stack before returning to a row at wider breakpoints. Preserve content access when simplifying this presentation for touch or reduced-motion contexts.

## Elevation & Depth

The standard app communicates depth through distinct navy tones, matte blue gradients, thin borders, and short card lift on pointer hover. Shadows reinforce interactive states and primary actions. The prototype deliberately uses stronger depth cues: layered shadows, translucent blue surfaces, backdrop blur, specular lighting, and perspective transforms.

**The Motion Boundary Rule.** Scroll progress, one-time content reveals, and state transitions may appear in standard task flows. A bounded 3D role deck is allowed on the home Bulletin Board because it directly supports role discovery. Keep magnetic controls and the full specular exhibit specific to `/test-scroll`.

## Shapes

The standard app combines 12px control corners, 16px inset panels, and larger 24px cards or dialog shells. Chips and compact status indicators are pill-shaped. The prototype’s large deck cards use more generous 32px corners. Borders are thin and cool-toned; do not add a second decorative border when an elevation shadow already defines the surface.

## Components

### Buttons
- **Shape:** Rounded control corners (12px) in the standard app.
- **Primary:** Blue fill, white semibold or bold label, compact padding; the hover state shifts to a lighter blue. Focus uses a visible sky-blue outline.
- **Quiet:** Text and icon controls use slate text at rest and brighten on hover.
- **Prototype magnetic button:** Its visual treatment comes from the supplied page class, while the `MagneticButton` wrapper adds pointer-following translation. Keep it within the prototype.

### Chips
- **Style:** Muted slate text on a lifted slate fill with a cool border for skill tags. Category and status colors may vary to preserve their meaning.
- **State:** Cross-campus, role status, and match badges remain legible labels; do not make them look like primary actions.

### Cards / Containers
- **Corner Style:** Larger app cards and dialogs (24px); inset rows use tighter corners.
- **Background:** Raised navy panel or inset navy for nested role content.
- **Shadow Strategy:** Border at rest; a soft shadow or accent lift may reinforce hover on interactive cards.
- **Distinctive behavior:** Project cards keep metadata, match context, open roles, and their detail action together.

### Inputs / Fields
- **Style:** Inset navy fill with a cool outline and 12px corners.
- **Focus:** Sky-blue border and visible two-pixel focus halo; caret uses the same accent.
- **Placeholder:** Quiet slate text.

### Navigation
- **Style:** Sticky dark rail with a thin bottom border and compact icon-and-label links.
- **Active:** Sky-blue text over a subtle blue wash with a fine outline; inactive links brighten against the rail on hover.
- **Prototype:** The shared Navbar remains in place above the prototype stage.

### Role Application Dialog
The dialog organizes role context, skill compatibility, applicant identity, pitch input, and actions in one focused surface. Keep success, incomplete-profile, loading, and error states inside the same hierarchy; the dialog itself is a workflow component, not a general card pattern.

### Opportunity Badge
The rotating opportunity badge is a signature board element. It cycles through campus opportunity types with a short fade and vertical shift; preserve its compact pill form and keep its message readable while changing.

### Kinetic Role Deck
The home Bulletin Board can feature up to five open roles in a sticky scroll track. Its left rail shows the current role and provides direct card jumps; Arrow Up and Arrow Down work while the stage is focused. Cards show the project, university, required skills, profile-based match, and an apply action. Keep a visible path to the full opportunity list. On touch screens, use 75vh of scroll travel per card and simpler depth; with reduced motion, present all cards in normal document flow.

### Igloo Kinetic Exhibit
The `/test-scroll` prototype expresses scroll progress through stacked cards that peel away, change scale and depth, and respond to pointer movement with tilt and a radial reflection. Preserve the full exhibit there and keep it usable without pointer movement.

## Do's and Don'ts

### Do:
- **Do** use the semantic `sf-*` colors and shared surface, inset, chip, and primary-button patterns for new standard UI.
- **Do** use blue as the main action signal and sky blue for secondary emphasis and focus.
- **Do** retain distinct status colors where they communicate role state or outcome.
- **Do** keep the full specular exhibit specific to `/test-scroll`, with only the bounded featured-role deck on the home board.
- **Do** use reduced-motion alternatives and leave content visible before enhancement.

### Don't:
- **Don't** spread the prototype’s glass, cursor shine, or kinetic card deck across routine application screens beyond the featured-role deck on the home board.
- **Don't** use a badge or chip as a substitute for an action button.
- **Don't** add a new neutral or accent color when an existing semantic token already expresses the same role.
- **Don't** remove the visible keyboard focus treatment from interactive controls.
