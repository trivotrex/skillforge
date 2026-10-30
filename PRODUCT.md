# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

University students looking for project roles, campus initiatives, hackathon teams, and collaborators. Student organization and project leaders are the other side of the platform: they publish opportunities, review applicants, and assemble teams.

## Product Purpose

SkillForge connects student skills with opportunities to contribute to campus projects and organizations. Success means students can find roles that fit their interests and skills, apply with context, and join teams; organizers can find and evaluate suitable contributors.

## Positioning

SkillForge combines campus opportunity listings with student profiles and skill based role matching. It supports discovery within a student’s university as well as cross university discovery, so campus recruitment can extend beyond a single institution.

## Operating Context

The initial intended market is public and private universities across Indonesia. International expansion is a future plan, not a current launch commitment. Students build profiles with their major, cohort year, skills, bio, and portfolio. They browse and filter projects or roles, assess skill compatibility, and submit a pitch. Project and organization leaders create opportunities, review applications, and manage project and role status. Students can also browse student profiles and invite available collaborators.

## Capabilities and Constraints

- Web application built with Next.js App Router, React, and TypeScript.
- Supabase provides authentication and PostgreSQL persistence when configured; the project also includes a local prototype sandbox with sample campus profiles and opportunities.
- University affiliation is checked using institution/domain verification and a seeded list of Indonesian universities. The product supports cross campus discovery; global expansion remains future intent.
- Skill matching compares profile skills with role requirements and displays matched and missing skills. The implementation also includes an academic major alignment bonus.
- Roles can be categorized under student projects, clubs/UKM, and campus events. Additional categories appear in the application interface.
- Applicants can track application status; project leaders can review and accept or reject applications.
- Email verification is part of the account flow.

## Evidence on Hand

- Product description and workflow documentation in `README.md`.
- Current application routes and implementation under `src/app/` and reusable components under `src/components/`.
- Database schema and access policies in `supabase/schema.sql`.
- Seeded university directory and skill matching implementation in `src/lib/universities.ts` and `src/lib/matchmaking.ts`.
- The repository includes sample prototype data. No independently verified customer outcomes, testimonials, or adoption metrics are documented; future work must not invent them.

## Product Principles

- Make it easy for students to find meaningful ways to contribute and build experience.
- Help organizers form capable teams by connecting opportunities to relevant skills.
- Keep campus affiliation and the choice between campus scoped and cross campus discovery clear.
- Make match explanations legible through matched and missing skills rather than presenting a score without context.
- Treat international expansion as future scope until its requirements are confirmed.

## Brand Commitments

The product name is SkillForge. Its current product language uses campus recruitment terms including “UKM” and “oprec”; preserve these terms where they are meaningful to Indonesian campus users.
