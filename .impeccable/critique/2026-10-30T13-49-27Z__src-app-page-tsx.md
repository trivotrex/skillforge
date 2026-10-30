---
target: SkillForge main discovery-to-application journey
total_score: 21
max_score: 40
na_heuristics:
p0_count: 0
p1_count: 2
target_identity: "file:D:\\Code\\Skillforge\\src\\app\\page.tsx"
target_fingerprint: "sha256:eb770addf05233ba108b0fd5575c3aaf3cd4b9568187465777e19099fc013c9f"
target_path: "D:\\Code\\Skillforge\\src\\app\\page.tsx"
timestamp: 2026-10-30T13-49-27Z
slug: src-app-page-tsx
---
# SkillForge UX Critique

⚠️ DEGRADED: single-context (the first command attempt used an unresolved launcher name and the initial detector run preceded the independent review; subsequent reviews were completed by two isolated sub-agents and the detector was rerun after Assessment A).

Target: `src/app/page.tsx`; journey includes `/talent`, `/projects/[id]`, `RoleApplyModal`, `/dashboard`, and `/test-scroll`.

## Design Health Score

| # | Nielsen heuristic | Score | Evidence |
|---|---|---:|---|
| 1 | Visibility of system status | 2/4 | Loading/empty states exist; application success disappears after 1.5 seconds. |
| 2 | Match between system and real world | 2/4 | Campus roles and skill cues map to the task, but “compatibility” suggests stronger evidence than heuristic overlap provides. |
| 3 | User control and freedom | 2/4 | Search/filter controls and cancel exist; modal lacks Escape and focus management. |
| 4 | Consistency and standards | 2/4 | Intentional prototype boundary, but standard surfaces mix tokens and page-specific colors/type sizes. |
| 5 | Error prevention | 2/4 | Apply guards sign-in and pitch; fuzzy skill match can overstate fit. |
| 6 | Recognition rather than recall | 3/4 | Role skills and project context remain visible; search hints are placeholder-only. |
| 7 | Flexibility and efficiency | 3/4 | Campus scope, search, filters, and dashboard views support multiple workflows. |
| 8 | Aesthetic and minimalist design | 2/4 | Strong dark campus-console identity, with dense metadata and very small text competing for attention. |
| 9 | Help users recognize, diagnose, and recover from errors | 2/4 | Apply error exists, but errors/success aren’t announced to assistive technology; success auto-dismisses. |
| 10 | Help and documentation | 1/4 | Little explanation of match percentages or campus terminology. |
| **Total** | | **21/40 — Acceptable, focused improvements needed** | |

## Design specificity

The standard app has a recognizable campus operations direction and the `/test-scroll` specular 3D exhibit is clearly a separate visual mode, consistent with the documented intent. The product-specific campus and role content gives the board some identity, but the default UI still relies on familiar dark dashboard cards and mixed raw color/type values. Keep the kinetic lighting and card peeling inside the prototype; the separation is an intentional strength, while reduced-motion support remains necessary.

## Journey and cognitive load

Discovery offers several relevant controls at once (campus scope, category, skill, search, and related filters), which makes the first scan more decision-heavy than it needs to be. Group secondary filters or show an active-filter summary with a clear reset. Project details present role and required skills before the application CTA, a sensible sequence. The highest-stakes moment is the pitch submission: the dialog lacks keyboard/screen-reader scaffolding and the success confirmation closes in 1.5 seconds, weakening reassurance at the end of the journey. Dashboard loading state exists, but the reviewed browser session remained on its skeleton and did not establish a successful signed-in state.

## Strengths

- Campus scope, role details, required skills, and matched/missing skills connect the product’s core job to the interface.
- Search/filter controls and meaningful loading and empty states support discovery.
- The restrained main app and kinetic prototype have distinct, documented purposes.

## Priority issues

1. **P1 — Make role application accessible and reassuring.** `RoleApplyModal` lacks dialog semantics, an accessible name, focus trap/initial focus, Escape handling, and focus return; the textarea label is unassociated. Announce errors and success, and let the user dismiss completion rather than timing it out. This blocks or weakens the primary conversion for keyboard and screen-reader users.
2. **P1 — Explain and calibrate the skill-match percentage.** `calculateSkillMatch` uses substring overlap and a major-alignment bonus; roles with no required skills can show 100%. Explain the calculation and represent “no requirements” distinctly so a heuristic is not mistaken for a probability or guaranteed fit.
3. **P2 — Label and simplify discovery controls.** Home/talent search relies on placeholder text, and multiple filters appear together. Add persistent labels, active-filter summary, and a straightforward reset path.
4. **P2 — Support reduced motion in the kinetic prototype.** Scroll-driven card peeling and decorative pulse/spin/bounce effects lack an intentional reduced-motion alternative. Preserve the separate aesthetic while making it opt-in/less kinetic when requested.

## Persona red flags

- **Screen-reader applicant:** cannot reliably identify or operate the application dialog and may miss its success message.
- **New student:** may interpret a high match percentage as a promise without an explanation of the heuristic, or not know campus-specific terms.
- **Student filtering on a small screen:** must parse several controls and compact metadata; touch behavior and responsive experience were not exercised in this review.

## Minor observations

The live sample board included placeholder-like names, which made realistic trust and hierarchy difficult to judge. Empty/loading states are present. No contrast ratios were numerically measured.

## Questions to sharpen the next pass

1. Should match percentages be kept, or replaced with a simpler “skills matched / required” explanation?
2. Which is the primary conversion to optimize first: application submission or project discovery?
3. Should the `/test-scroll` deck remain a non-default prototype until reduced-motion and touch paths are ready?
