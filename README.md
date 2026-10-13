# SkillForge — Internal Campus Skill-Matching & Project Recruitment Platform

SkillForge is a full-stack campus platform built for university students and student organizations (UKM, BEM, laboratory initiatives, and hackathon teams). It pairs student profiles with project recruitment posts using a real-time **Smart Match Compatibility Engine**, streamlining application submissions, applicant reviewing, and team assembly.

---

## ⚡ Tech Stack

- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS + Accessible Minimalist UI + Lucide Icons
- **Database & Auth**: Supabase (PostgreSQL, Supabase Auth, Row Level Security)
- **Deployment Target**: Vercel

---

## 🗄️ Database Architecture & Supabase Schema

The complete database schema migration script is located at:
[`supabase/schema.sql`](./supabase/schema.sql)

### Tables Implemented:
1. **`profiles`**
   - `id`: UUID (Primary Key, references `auth.users(id)` ON DELETE CASCADE)
   - `full_name`: TEXT
   - `major`: TEXT
   - `cohort_year`: INTEGER (e.g., 2024)
   - `skill_tags`: TEXT[] (e.g., `["Next.js", "TypeScript", "Tailwind CSS", "UI/UX"]`)
   - `bio`: TEXT
   - `portfolio_url`: TEXT
   - `created_at`: TIMESTAMPTZ

2. **`organizations_or_projects`**
   - `id`: UUID (Primary Key, default `gen_random_uuid()`)
   - `creator_id`: UUID (Foreign Key references `profiles(id)` ON DELETE CASCADE)
   - `title`: TEXT
   - `description`: TEXT
   - `category`: TEXT (Constraint: `'Student Project' | 'Club/UKM' | 'Campus Event'`)
   - `status`: TEXT (Constraint: `'Open' | 'Closed'`)
   - `created_at`: TIMESTAMPTZ

3. **`roles_needed`** (Sub-positions under projects/orgs)
   - `id`: UUID (Primary Key, default `gen_random_uuid()`)
   - `project_id`: UUID (Foreign Key references `organizations_or_projects(id)` ON DELETE CASCADE)
   - `role_title`: TEXT (e.g., "Lead Frontend Developer", "Creative Art Director")
   - `required_skills`: TEXT[]
   - `status`: TEXT (Constraint: `'Open' | 'Filled'`)
   - `created_at`: TIMESTAMPTZ

4. **`applications`**
   - `id`: UUID (Primary Key, default `gen_random_uuid()`)
   - `role_id`: UUID (Foreign Key references `roles_needed(id)` ON DELETE CASCADE)
   - `applicant_id`: UUID (Foreign Key references `profiles(id)` ON DELETE CASCADE)
   - `message`: TEXT (Pitch note & introduction)
   - `status`: TEXT (Constraint: `'Pending' | 'Accepted' | 'Rejected'`)
   - `created_at`: TIMESTAMPTZ
   - Unique Constraint: `(role_id, applicant_id)`

### Row Level Security (RLS) Policies
- **Profiles**: Publicly readable by authenticated students; only owners can update their own profile.
- **Projects**: Publicly readable; authenticated users can insert posts; only project creators can modify or close posts.
- **Roles**: Publicly readable; project creators can manage sub-roles under their projects.
- **Applications**: Applicants can view their submitted applications; project creators can view incoming applications for their posts and toggle decision status (`'Accepted'` / `'Rejected'`).
- **Auth Trigger**: `handle_new_user()` PostgreSQL function triggers on `auth.users` insert to provision a corresponding profile row automatically.

---

## 🚀 Quick Start (Local Development)

### 1. Clone & Install Dependencies
```bash
git clone <your-repo-url>
cd skillforge
npm install
```

### 2. Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Configure your Supabase project keys:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> **Note on Zero-Config Prototype Sandbox**:
> If you run the project without setting Supabase keys, SkillForge automatically runs in a high-fidelity **local prototype sandbox** preloaded with realistic campus projects and student personas (Adrian [CS], Nadia [Design], Kevin [Business], Fikri [Robotics]). You can immediately test all features (creating posts, submitting applications, and reviewing applicants) before provisioning your Supabase project.

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ☁️ Step-by-Step Vercel & Supabase Deployment Guide

### Phase 1: Set Up Supabase
1. Log in to [Supabase](https://supabase.com) and click **"New Project"**.
2. Select your organization, name the project (e.g., `skillforge-campus`), set a database password, and choose your nearest region.
3. Once the database is ready, navigate to the **SQL Editor** tab from the left sidebar.
4. Open [`supabase/schema.sql`](./supabase/schema.sql), copy the entire SQL script, paste it into the Supabase SQL Editor, and click **"Run"**.
5. Go to **Project Settings** -> **API**:
   - Copy **Project URL** (`https://<project-ref>.supabase.co`)
   - Copy **anon public Key** (`ey...`)

### Phase 2: Deploy to Vercel
1. Push your repository to GitHub, GitLab, or Bitbucket.
2. Go to the [Vercel Dashboard](https://vercel.com/dashboard) and click **"Add New"** -> **"Project"**.
3. Import your `skillforge` repository.
4. In the **Environment Variables** section, add the two variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = `<your-supabase-project-url>`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `<your-supabase-anon-key>`
5. Click **"Deploy"**.
6. Vercel will run `npm run build` and deploy your application to a global edge network.

---

## 🎯 Key Workflows & Features

### 1. Auth & Onboarding Flow
- Sign up with campus or personal email.
- Profile onboarding modal captures full name, university major, graduation cohort year, bio, and multi-skill tags.
- Persistent banner warns users if their profile is incomplete.

### 2. Bounty Board & Smart Search Feed (`/`)
- Real-time search across project titles, descriptions, roles, and skills.
- Category tabs: `'Student Project'`, `'Club/UKM'`, `'Campus Event'`.
- Filter by specific skill tags (e.g. Next.js, Figma, Python, Computer Vision).
- **"Only roles matching my skills"** toggle filters feed to personalized compatibility.

### 3. Post Creation (`/projects/create`)
- Project leaders can define project overview, mission, and category.
- Dynamic sub-position builder: attach multiple roles with distinct skill tag requirements.

### 4. Smart Match Compatibility Engine
- Case-normalized skill comparison calculates percentage compatibility:
  - 🎯 **100% Match**: Perfect compatibility
  - ⚡ **66-99%**: Strong match
  - 🔹 **33-65%**: Moderate match
- Shows visual breakdown of matched skills vs missing skills.

### 5. Application & Committee Review System
- Applicants submit customized pitch notes per role.
- Project leaders review incoming applications in `/dashboard`:
  - View applicant's major, cohort year, bio, portfolio link.
  - Review compatibility breakdown and pitch message.
  - Make real-time decisions: **Accept** or **Reject** with status badges (`Pending`, `Accepted`, `Rejected`).

### 6. User Dashboard (`/dashboard`)
- **"Projects I'm Running"**: Post status toggles (Open/Closed), role status toggles (Open/Filled), candidate review modal.
- **"Applications I've Submitted"**: Live status tracking of all sent applications.

---

## 🧪 Build & Quality Verification

```bash
npm run lint   # ESLint 9 validation (0 errors, 0 warnings)
npm run build  # Next.js App Router production build
```
