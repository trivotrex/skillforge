const fs = require('fs');
const path = require('path');

function updateFile(filePath, updater) {
  const fullPath = path.resolve(filePath);
  let content = fs.readFileSync(fullPath, 'utf8');
  const isCRLF = content.includes('\r\n');
  const normalized = isCRLF ? content.replace(/\r\n/g, '\n') : content;
  
  const updated = updater(normalized);
  if (updated === normalized) {
    console.log(`[NO CHANGE] ${filePath}`);
    return false;
  }
  
  const finalContent = isCRLF ? updated.replace(/\n/g, '\r\n') : updated;
  fs.writeFileSync(fullPath, finalContent, 'utf8');
  console.log(`[UPDATED] ${filePath}`);
  return true;
}

// ====================================================
// 1. src/components/ProjectCard.tsx
// ====================================================
updateFile('src/components/ProjectCard.tsx', (code) => {
  let res = code;

  // Import StatusBadge
  if (!res.includes('StatusBadge')) {
    res = res.replace(
      "import { SmartMatchBadge } from './SmartMatchBadge';",
      "import { SmartMatchBadge } from './SmartMatchBadge';\nimport { StatusBadge } from './ui/StatusBadge';"
    );
  }

  // Header layout & spacing
  const targetHeader = `        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="sf-chip rounded-lg px-2 py-1 text-[11px]">{campusLabel}</span>
            {!isProjectOpen && (
              <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-400 border border-slate-700">
                Closed
              </span>
            )}
          </div>
          <span className="flex items-center gap-1.5">
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formattedDate}
          </span>
        </div>`;

  const replHeader = `        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="sf-chip rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-200 bg-[#16223e] border border-[#24375b]">
              {campusLabel}
            </span>
            {!isProjectOpen && (
              <StatusBadge status="Closed" size="sm" showDot={false} />
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span className="font-medium text-slate-300">{project.category}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>{formattedDate}</span>
            </span>
          </div>
        </div>`;

  if (res.includes(targetHeader)) {
    res = res.replace(targetHeader, replHeader);
  }

  // Author typesetting
  const targetAuthor = `        <p className="mt-1.5 text-xs text-slate-400">
          By {project.creator?.full_name || 'Campus Student'}
          {project.creator?.major ? \` · \${project.creator.major}\` : ''}
        </p>`;

  const replAuthor = `        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
          <span>By <strong className="text-slate-300 font-medium">{project.creator?.full_name || 'Campus Student'}</strong></span>
          {project.creator?.major && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{project.creator.major}</span>
            </>
          )}
        </div>`;

  if (res.includes(targetAuthor)) {
    res = res.replace(targetAuthor, replAuthor);
  }

  // Skill match line - remove AI-slop repetitive label
  const targetSkillMatch = `        {bestMatchRole && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sf-border pt-3 text-xs">
            <span className="text-slate-400">Closest skill overlap · {bestMatchRole.role_title}</span>
            <SmartMatchBadge
              userSkills={userSkills}
              requiredSkills={bestMatchRole.required_skills}
              compact
            />
          </div>
        )}`;

  const replSkillMatch = `        {bestMatchRole && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sf-border pt-3 text-xs">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <span className="text-slate-400 font-normal">Role fit:</span>
              <span>{bestMatchRole.role_title}</span>
            </span>
            <SmartMatchBadge
              userSkills={userSkills}
              requiredSkills={bestMatchRole.required_skills}
              compact
            />
          </div>
        )}`;

  if (res.includes(targetSkillMatch)) {
    res = res.replace(targetSkillMatch, replSkillMatch);
  }

  // Roles summary counter
  const targetRolesSummary = `          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-300">Roles</span>
            <span className="text-slate-400">
              {!isProjectOpen
                ? 'Project Closed'
                : \`\${openRoles.length} open\${filledRoles > 0 ? \` · \${filledRoles} filled\` : ''}\`}
            </span>
          </div>`;

  const replRolesSummary = `          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-300">Positions</span>
            <span className="text-slate-400 flex items-center gap-1.5">
              {!isProjectOpen ? (
                <StatusBadge status="Closed" size="sm" />
              ) : (
                <>
                  <span className="font-semibold text-white">{openRoles.length} open</span>
                  {filledRoles > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>{filledRoles} filled</span>
                    </>
                  )}
                </>
              )}
            </span>
          </div>`;

  if (res.includes(targetRolesSummary)) {
    res = res.replace(targetRolesSummary, replRolesSummary);
  }

  return res;
});

// ====================================================
// 2. src/app/page.tsx
// ====================================================
updateFile('src/app/page.tsx', (code) => {
  let res = code;

  // Rewrite hero slogans with grounded campus copy
  const targetHero = `                <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl">
                  Find a campus project.
                  <span className="block pb-1 text-sky-200">Build your team.</span>
                </h1>
                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  Browse student projects, campus events, and open roles across Indonesia. Compare the listed skills, then apply with a short introduction.
                </p>`;

  const replHero = `                <h1 className="text-4xl font-black leading-[1.06] tracking-tight text-white sm:text-6xl">
                  Build with your campus.
                  <span className="block pb-1 text-sky-200">Form your project team.</span>
                </h1>
                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base font-normal">
                  Connect with student engineers, designers, and organizers across UI, ITB, BINUS, UGM, and Indonesian universities. Browse active student projects, find open roles matching your stack, and apply directly.
                </p>`;

  if (res.includes(targetHero)) {
    res = res.replace(targetHero, replHero);
  }

  // Side card headline & copy
  const targetSideCard = `                <h2 className="text-xl font-bold leading-tight text-white sm:text-2xl">Make a place for your skills.</h2>
                <p className="mt-2 text-sm leading-relaxed text-blue-100/80">
                  Explore student-led work and connect with teams looking for your strengths.
                </p>`;

  const replSideCard = `                <h2 className="text-xl font-black leading-tight text-white sm:text-2xl">Verified Student Teams.</h2>
                <p className="mt-2 text-sm leading-relaxed text-blue-100/80">
                  Join collegiate competitions, UKM initiatives, and student startups with verified academic profiles.
                </p>`;

  if (res.includes(targetSideCard)) {
    res = res.replace(targetSideCard, replSideCard);
  }

  return res;
});

// ====================================================
// 3. src/app/dashboard/page.tsx
// ====================================================
updateFile('src/app/dashboard/page.tsx', (code) => {
  let res = code;

  // Import StatusBadge
  if (!res.includes('StatusBadge')) {
    res = res.replace(
      "import { ApplicantReviewModal } from '@/components/ApplicantReviewModal';",
      "import { ApplicantReviewModal } from '@/components/ApplicantReviewModal';\nimport { StatusBadge } from '@/components/ui/StatusBadge';"
    );
  }

  // 1. Incoming Candidate Status Badge
  const targetIncomingBadge = `<div className="flex items-center gap-3 shrink-0">
                      <span
                        className={\`text-xs font-bold px-2.5 py-1 rounded-full \${
                          app.status === 'Accepted'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                            : app.status === 'Shortlisted'
                            ? 'bg-sky-950 text-sky-300 border border-sky-800/60'
                            : app.status === 'Declined'
                            ? 'bg-slate-800 text-slate-400 border border-slate-700'
                            : 'bg-amber-950 text-amber-300 border border-amber-800/60'
                        }\`}
                      >
                        {app.status}
                      </span>`;

  const replIncomingBadge = `<div className="flex items-center gap-3 shrink-0">
                      <StatusBadge status={app.status} size="md" />`;

  if (res.includes(targetIncomingBadge)) {
    res = res.replace(targetIncomingBadge, replIncomingBadge);
  }

  // 2. Candidate metadata spacing
  const targetCandidateMeta = `<div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
                          {app.applicant?.major || 'Undeclared'} • Class of {app.applicant?.cohort_year}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          {new Date(app.created_at).toLocaleDateString()}
                        </span>
                      </div>`;

  const replCandidateMeta = `<div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <span>{app.applicant?.major || 'Undeclared'}</span>
                          {app.applicant?.cohort_year && (
                            <>
                              <span aria-hidden="true" className="text-slate-600">·</span>
                              <span>Class of {app.applicant.cohort_year}</span>
                            </>
                          )}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{new Date(app.created_at).toLocaleDateString()}</span>
                        </span>
                      </div>`;

  if (res.includes(targetCandidateMeta)) {
    res = res.replace(targetCandidateMeta, replCandidateMeta);
  }

  // 3. Submitted Application status badge
  const targetSubmittedBadge = `<div className="flex items-center gap-2 shrink-0">
                      <span
                        className={\`text-xs font-bold px-3 py-1 rounded-full \${
                          app.status === 'Accepted'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                            : app.status === 'Shortlisted'
                            ? 'bg-sky-950 text-sky-300 border border-sky-800/60'
                            : app.status === 'Declined'
                            ? 'bg-slate-800 text-slate-400 border border-slate-700'
                            : 'bg-amber-950 text-amber-300 border border-amber-800/60'
                        }\`}
                      >
                        {app.status}
                      </span>`;

  const replSubmittedBadge = `<div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={app.status} size="md" />`;

  if (res.includes(targetSubmittedBadge)) {
    res = res.replace(targetSubmittedBadge, replSubmittedBadge);
  }

  // 4. Submitted Application lead & date metadata spacing
  const targetSubmittedMeta = `<div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                        <span>Lead: {creator?.full_name || 'Project Lead'}</span>
                        <span>Submitted {new Date(app.created_at).toLocaleDateString()}</span>
                      </div>`;

  const replSubmittedMeta = `<div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>Lead: <strong className="text-slate-200 font-semibold">{creator?.full_name || 'Project Lead'}</strong></span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>Submitted {new Date(app.created_at).toLocaleDateString()}</span>
                      </div>`;

  if (res.includes(targetSubmittedMeta)) {
    res = res.replace(targetSubmittedMeta, replSubmittedMeta);
  }

  // 5. Workmate Invitation status badge
  const targetInvBadge = `<span
                        className={\`text-xs font-bold px-3 py-1 rounded-full \${
                          inv.status === 'Accepted'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }\`}
                      >
                        {inv.status}
                      </span>`;

  const replInvBadge = `<StatusBadge status={inv.status} size="md" />`;

  if (res.includes(targetInvBadge)) {
    res = res.replace(targetInvBadge, replInvBadge);
  }

  return res;
});

// ====================================================
// 4. src/app/projects/[id]/page.tsx
// ====================================================
updateFile('src/app/projects/[id]/page.tsx', (code) => {
  let res = code;

  // Import StatusBadge
  if (!res.includes('StatusBadge')) {
    res = res.replace(
      "import { SmartMatchBadge } from '@/components/SmartMatchBadge';",
      "import { SmartMatchBadge } from '@/components/SmartMatchBadge';\nimport { StatusBadge } from '@/components/ui/StatusBadge';"
    );
  }

  // Project status badge in header
  const targetProjStatus = `            <span
              className={\`text-xs font-medium px-2.5 py-1 rounded-full \${
                project.status === 'Open'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }\`}
            >
              {project.status === 'Open' ? '● Open for Recruitment' : 'Closed'}
            </span>`;

  const replProjStatus = `<StatusBadge status={project.status} size="md" />`;

  if (res.includes(targetProjStatus)) {
    res = res.replace(targetProjStatus, replProjStatus);
  }

  // Creator metadata spacing
  const targetCreatorMeta = `            <div className="text-xs">
              <span className="font-bold text-white block text-sm">
                Lead: {project.creator?.full_name || 'Campus Student'}
              </span>
              <span className="text-slate-400">
                {project.creator?.major || 'University Student'}
                {project.creator?.cohort_year ? \` (Class of \${project.creator.cohort_year})\` : ''}
              </span>`;

  const replCreatorMeta = `            <div className="text-xs">
              <span className="font-bold text-white block text-sm">
                Lead: {project.creator?.full_name || 'Campus Student'}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-slate-400 mt-0.5">
                <span>{project.creator?.major || 'University Student'}</span>
                {project.creator?.cohort_year && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>Class of {project.creator.cohort_year}</span>
                  </>
                )}
              </div>`;

  if (res.includes(targetCreatorMeta)) {
    res = res.replace(targetCreatorMeta, replCreatorMeta);
  }

  // Role status badge in roles list
  const targetRoleBadge = `                    <span
                      className={\`text-[11px] font-bold px-2.5 py-0.5 rounded-full \${
                        isRoleOpen
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }\`}
                    >
                      {!isProjectOpen
                        ? 'Project Closed'
                        : role.status === 'Filled'
                        ? 'Position Filled'
                        : 'Open'}
                    </span>`;

  const replRoleBadge = `<StatusBadge status={!isProjectOpen ? 'Closed' : role.status} size="sm" />`;

  if (res.includes(targetRoleBadge)) {
    res = res.replace(targetRoleBadge, replRoleBadge);
  }

  // Applied badge on role card
  const targetAppliedBadge = `                        <span
                          className={\`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider \${
                            existingApplication.status === 'Accepted'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                              : existingApplication.status === 'Shortlisted'
                              ? 'bg-sky-950 text-sky-300 border border-sky-800/60'
                              : existingApplication.status === 'Declined'
                              ? 'bg-slate-800 text-slate-400 border border-slate-700'
                              : 'bg-amber-950 text-amber-300 border border-amber-800/60'
                          }\`}
                        >
                          {existingApplication.status}
                        </span>`;

  const replAppliedBadge = `<StatusBadge status={existingApplication.status} size="sm" />`;

  if (res.includes(targetAppliedBadge)) {
    res = res.replace(targetAppliedBadge, replAppliedBadge);
  }

  return res;
});

// ====================================================
// 5. src/components/ApplicantReviewModal.tsx
// ====================================================
updateFile('src/components/ApplicantReviewModal.tsx', (code) => {
  let res = code;

  // Import StatusBadge
  if (!res.includes('StatusBadge')) {
    res = res.replace(
      "import { SmartMatchBadge } from './SmartMatchBadge';",
      "import { SmartMatchBadge } from './SmartMatchBadge';\nimport { StatusBadge } from './ui/StatusBadge';"
    );
  }

  // Replace ad-hoc modal header badge with unified StatusBadge
  const targetModalBadge = `              <span
                className={\`text-xs font-bold px-2.5 py-0.5 rounded-full border \${
                  currentStatus === 'Accepted'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : currentStatus === 'Shortlisted'
                    ? 'bg-sky-500/10 text-sky-300 border-sky-500/30'
                    : currentStatus === 'Declined'
                    ? 'bg-slate-800 text-slate-400 border-slate-700'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }\`}
              >
                {currentStatus}
              </span>`;

  const replModalBadge = `<StatusBadge status={currentStatus} size="sm" />`;

  if (res.includes(targetModalBadge)) {
    res = res.replace(targetModalBadge, replModalBadge);
  }

  // Candidate metadata spacing
  const targetCandidateProfile = `              <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
                {applicant?.major || 'Undeclared'} • Class of {applicant?.cohort_year || '2024'}
              </p>`;

  const replCandidateProfile = `              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                <GraduationCap className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>{applicant?.major || 'Undeclared'}</span>
                {applicant?.cohort_year && (
                  <>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>Class of {applicant.cohort_year}</span>
                  </>
                )}
              </div>`;

  if (res.includes(targetCandidateProfile)) {
    res = res.replace(targetCandidateProfile, replCandidateProfile);
  }

  return res;
});

// ====================================================
// 6. src/app/talent/page.tsx
// ====================================================
updateFile('src/app/talent/page.tsx', (code) => {
  let res = code;

  // Add deterministic avatar gradient generator
  if (!res.includes('getAvatarGradient')) {
    const avatarHelper = `const AVATAR_GRADIENTS = [
  'from-blue-600 to-indigo-600 shadow-blue-900/30',
  'from-emerald-600 to-teal-700 shadow-emerald-900/30',
  'from-purple-600 to-indigo-700 shadow-purple-900/30',
  'from-amber-600 to-orange-700 shadow-amber-900/30',
  'from-sky-600 to-cyan-700 shadow-sky-900/30',
  'from-rose-600 to-pink-700 shadow-rose-900/30',
];

function getAvatarGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}
`;

    res = res.replace(
      "export default function TalentDirectoryPage() {",
      `${avatarHelper}\nexport default function TalentDirectoryPage() {`
    );
  }

  // Update talent card avatar from generic blue to dynamic avatar gradient
  const targetAvatar = `<div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-md shadow-blue-600/30 group-hover:scale-105 transition-transform">
                          {t.full_name?.charAt(0) || 'S'}
                        </div>`;

  const replAvatar = `<div className={\`w-12 h-12 rounded-2xl bg-gradient-to-tr \${getAvatarGradient(t.full_name || 'Student')} text-white font-black text-lg flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0\`}>
                          {t.full_name?.charAt(0) || 'S'}
                        </div>`;

  if (res.includes(targetAvatar)) {
    res = res.replace(targetAvatar, replAvatar);
  }

  // Update student major/class year typesetting with dot separator
  const targetTalentMeta = `                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
                            {t.major || 'Student'} • {t.cohort_year || '2024'}
                          </p>`;

  const replTalentMeta = `                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                            <GraduationCap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span>{t.major || 'Undergraduate'}</span>
                            {t.cohort_year && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span>Class of {t.cohort_year}</span>
                              </>
                            )}
                          </div>`;

  if (res.includes(targetTalentMeta)) {
    res = res.replace(targetTalentMeta, replTalentMeta);
  }

  return res;
});

// ====================================================
// 7. src/components/ApplicationMessageDrawer.tsx
// ====================================================
updateFile('src/components/ApplicationMessageDrawer.tsx', (code) => {
  let res = code;

  // Import StatusBadge
  if (!res.includes('StatusBadge')) {
    res = res.replace(
      "import { useAuth } from '@/context/AuthContext';",
      "import { useAuth } from '@/context/AuthContext';\nimport { StatusBadge } from './ui/StatusBadge';"
    );
  }

  // Replace drawer status badge
  const targetDrawerBadge = `              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-white text-sm">
                  {otherParty?.full_name || 'Team Member'}
                </h3>
                <span
                  className={\`text-[10px] font-bold px-2 py-0.5 rounded-full border \${
                    application.status === 'Accepted'
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800/60'
                      : 'bg-sky-950 text-sky-300 border-sky-800/60'
                  }\`}
                >
                  {application.status}
                </span>
              </div>`;

  const replDrawerBadge = `              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-white text-sm">
                  {otherParty?.full_name || 'Team Member'}
                </h3>
                <StatusBadge status={application.status} size="sm" />
              </div>`;

  if (res.includes(targetDrawerBadge)) {
    res = res.replace(targetDrawerBadge, replDrawerBadge);
  }

  return res;
});
