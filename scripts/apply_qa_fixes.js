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

// ----------------------------------------------------
// 1. RoleApplyModal.tsx
// ----------------------------------------------------
updateFile('src/components/RoleApplyModal.tsx', (code) => {
  let res = code;

  // Add isAvailable check and warning banner
  const targetCheck = `  if (!isOpen || !role || !project) return null;

  const handleSubmit = async (e: React.FormEvent) => {`;
  
  const replCheck = `  if (!isOpen || !role || !project) return null;

  const isAvailable = project.status === 'Open' && role.status === 'Open';

  const handleSubmit = async (e: React.FormEvent) => {`;

  if (res.includes(targetCheck)) {
    res = res.replace(targetCheck, replCheck);
  }

  // Inside handleSubmit, add guard
  const targetSubmitGuard = `    if (!user) {
      setError('Please sign in first to submit an application.');
      return;
    }
    if (!message.trim()) {`;

  const replSubmitGuard = `    if (!user) {
      setError('Please sign in first to submit an application.');
      return;
    }
    if (!isAvailable) {
      setError('Cannot apply: This project or role is closed and no longer accepting applications.');
      return;
    }
    if (!message.trim()) {`;

  if (res.includes(targetSubmitGuard)) {
    res = res.replace(targetSubmitGuard, replSubmitGuard);
  }

  // Add banner inside form if not available
  const targetFormStart = `<form onSubmit={handleSubmit} className="space-y-4">
              {needsOnboarding && (`;

  const replFormStart = `<form onSubmit={handleSubmit} className="space-y-4">
              {!isAvailable && (
                <div role="alert" className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>
                    This position is no longer accepting applications because the project or role has been closed.
                  </span>
                </div>
              )}
              {needsOnboarding && (`;

  if (res.includes(targetFormStart)) {
    res = res.replace(targetFormStart, replFormStart);
  }

  // Update submit button disabled state
  const targetSubmitBtn = `<button
                  type="submit"
                  disabled={isSubmitting || needsOnboarding}`;

  const replSubmitBtn = `<button
                  type="submit"
                  disabled={isSubmitting || needsOnboarding || !isAvailable}`;

  if (res.includes(targetSubmitBtn)) {
    res = res.replace(targetSubmitBtn, replSubmitBtn);
  }

  // Update submit button text when unavailable
  const targetBtnText = `{isSubmitting ? (
                    'Submitting...'
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Submit Application
                    </>
                  )}`;

  const replBtnText = `{isSubmitting ? (
                    'Submitting...'
                  ) : !isAvailable ? (
                    'Position Closed'
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Submit Application
                    </>
                  )}`;

  if (res.includes(targetBtnText)) {
    res = res.replace(targetBtnText, replBtnText);
  }

  return res;
});

// ----------------------------------------------------
// 2. src/app/projects/[id]/page.tsx
// ----------------------------------------------------
updateFile('src/app/projects/[id]/page.tsx', (code) => {
  let res = code;

  // Import Trash2 and useRouter
  if (!res.includes('Trash2')) {
    res = res.replace(
      "import { useParams } from 'next/navigation';",
      "import { useParams, useRouter } from 'next/navigation';"
    );
    res = res.replace(
      "  ArrowRight,\n} from 'lucide-react';",
      "  ArrowRight,\n  Trash2,\n} from 'lucide-react';"
    );
  }

  // Add router and deleteProject state
  const targetHook = `  const { user, profile } = useAuth();
  const [project, setProject] = useState<ProjectWithRoles | null>(null);`;

  const replHook = `  const router = useRouter();
  const { user, profile } = useAuth();
  const [project, setProject] = useState<ProjectWithRoles | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);`;

  if (res.includes(targetHook)) {
    res = res.replace(targetHook, replHook);
  }

  // Add handleDeleteProject function
  const targetLoadUserApps = `  useEffect(() => {
    loadProject();
    loadUserApps();
  }, [loadProject, loadUserApps]);`;

  const replLoadUserApps = `  useEffect(() => {
    loadProject();
    loadUserApps();
  }, [loadProject, loadUserApps]);

  const handleDeleteProject = async () => {
    if (!project) return;
    try {
      setIsDeleting(true);
      await dataService.deleteProject(project.id);
      router.push('/dashboard');
    } catch (err) {
      console.error('Failed to delete project', err);
      alert('Failed to delete project. Please try again.');
      setIsDeleting(false);
    }
  };`;

  if (res.includes(targetLoadUserApps)) {
    res = res.replace(targetLoadUserApps, replLoadUserApps);
  }

  // In creator box, add Delete Project button and confirmation modal
  const targetCreatorNotice = `{/* Creator Management Notice */}
        {isCreator && (
          <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-sky-300">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                <strong>You are the project leader.</strong> Manage incoming candidate applications in your dashboard.
              </span>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 font-bold text-sky-400 hover:text-sky-300 underline shrink-0"
            >
              Go to Leader Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}`;

  const replCreatorNotice = `{/* Creator Management Notice */}
        {isCreator && (
          <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-sky-300">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                <strong>You are the project leader.</strong> Manage incoming candidate applications in your dashboard.
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 font-bold text-xs transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Project
              </button>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 font-bold text-sky-400 hover:text-sky-300 underline"
              >
                Go to Leader Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}`;

  if (res.includes(targetCreatorNotice)) {
    res = res.replace(targetCreatorNotice, replCreatorNotice);
  }

  // Update role loop to strictly check project status and role status
  const targetRoleMap = `          {project.roles.map((role, index) => {
            const existingApplication = getApplicationForRole(role.id);
            const isRoleOpen = role.status === 'Open';

            return (
              <ScrollReveal key={role.id} delay={(index % 4) * 55} scrollLinked>
              <div className="sf-interactive-card flex flex-col justify-between gap-5 rounded-2xl border border-[#1e2d4a] bg-[#0f172a] p-5 shadow-md sm:p-6 md:flex-row md:items-center">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      {role.role_title}
                    </h3>
                    <span
                      className={\`text-[11px] font-bold px-2.5 py-0.5 rounded-full \${
                        isRoleOpen
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }\`}
                    >
                      {isRoleOpen ? 'Open' : 'Position Filled'}
                    </span>
                  </div>`;

  const replRoleMap = `          {project.roles.map((role, index) => {
            const existingApplication = getApplicationForRole(role.id);
            const isProjectOpen = project.status === 'Open';
            const isRoleOpen = isProjectOpen && role.status === 'Open';

            return (
              <ScrollReveal key={role.id} delay={(index % 4) * 55} scrollLinked>
              <div className="sf-interactive-card flex flex-col justify-between gap-5 rounded-2xl border border-[#1e2d4a] bg-[#0f172a] p-5 shadow-md sm:p-6 md:flex-row md:items-center">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base sm:text-lg font-bold text-white">
                      {role.role_title}
                    </h3>
                    <span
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
                        : role.status === 'Closed'
                        ? 'Position Closed'
                        : 'Open'}
                    </span>
                  </div>`;

  if (res.includes(targetRoleMap)) {
    res = res.replace(targetRoleMap, replRoleMap);
  }

  // Update right action column for role
  const targetRightAction = `                  ) : !isRoleOpen ? (
                    <span className="text-xs font-medium text-slate-400 bg-[#0c1427] border border-[#1e2d4a] px-3 py-1.5 rounded-xl">
                      Position Closed
                    </span>
                  ) : (`;

  const replRightAction = `                  ) : !isRoleOpen ? (
                    <span className="text-xs font-medium text-slate-400 bg-[#0c1427] border border-[#1e2d4a] px-3 py-1.5 rounded-xl">
                      {!project || project.status !== 'Open' ? 'Project Closed' : role.status === 'Filled' ? 'Position Filled' : 'Position Closed'}
                    </span>
                  ) : (`;

  if (res.includes(targetRightAction)) {
    res = res.replace(targetRightAction, replRightAction);
  }

  // Add Delete Confirmation Modal before closing </div> of ProjectDetailContent
  const targetEndModal = `      {/* Role Application Modal */}
      <RoleApplyModal
        isOpen={isApplyModalOpen}
        onClose={() => {
          setIsApplyModalOpen(false);
          setSelectedRole(null);
        }}
        role={selectedRole}
        project={project}
        onSuccess={() => {
          loadUserApps();
        }}
      />
    </div>`;

  const replEndModal = `      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0f172a] rounded-3xl max-w-md w-full border border-rose-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 text-rose-400 border border-rose-800/80 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Delete Project?</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Are you sure you want to delete <strong className="text-white">&ldquo;{project.title}&rdquo;</strong>? This action will permanently remove all associated roles and applicant records.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteProject}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/50 transition-all cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Application Modal */}
      <RoleApplyModal
        isOpen={isApplyModalOpen}
        onClose={() => {
          setIsApplyModalOpen(false);
          setSelectedRole(null);
        }}
        role={selectedRole}
        project={project}
        onSuccess={() => {
          loadUserApps();
        }}
      />
    </div>`;

  if (res.includes(targetEndModal)) {
    res = res.replace(targetEndModal, replEndModal);
  }

  return res;
});

// ----------------------------------------------------
// 3. src/app/page.tsx
// ----------------------------------------------------
updateFile('src/app/page.tsx', (code) => {
  let res = code;

  // Bug #1 & #2: totalOpenRoles only counts open roles where parent project is Open
  const targetTotalOpen = `  const totalOpenRoles = useMemo(() => {
    return projects.reduce(
      (acc, p) => acc + p.roles.filter((r) => r.status === 'Open').length,
      0
    );
  }, [projects]);`;

  const replTotalOpen = `  const totalOpenRoles = useMemo(() => {
    return projects.reduce(
      (acc, p) => p.status === 'Open' ? acc + p.roles.filter((r) => r.status === 'Open').length : acc,
      0
    );
  }, [projects]);`;

  if (res.includes(targetTotalOpen)) {
    res = res.replace(targetTotalOpen, replTotalOpen);
  }

  return res;
});

// ----------------------------------------------------
// 4. src/components/ProjectCard.tsx
// ----------------------------------------------------
updateFile('src/components/ProjectCard.tsx', (code) => {
  let res = code;

  // Ensure openRoles only considers open project
  const targetOpenRoles = `  const { profile } = useAuth();
  const userSkills = profile?.skill_tags || [];
  const openRoles = project.roles.filter((role) => role.status === 'Open');
  const filledRoles = project.roles.length - openRoles.length;`;

  const replOpenRoles = `  const { profile } = useAuth();
  const userSkills = profile?.skill_tags || [];
  const isProjectOpen = project.status === 'Open';
  const openRoles = isProjectOpen ? project.roles.filter((role) => role.status === 'Open') : [];
  const filledRoles = project.roles.length - openRoles.length;`;

  if (res.includes(targetOpenRoles)) {
    res = res.replace(targetOpenRoles, replOpenRoles);
  }

  // Add Closed indicator in the header
  const targetCampusLabel = `<div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="sf-chip rounded-lg px-2 py-1 text-[11px]">{campusLabel}</span>
          <span className="flex items-center gap-1.5">`;

  const replCampusLabel = `<div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="sf-chip rounded-lg px-2 py-1 text-[11px]">{campusLabel}</span>
            {!isProjectOpen && (
              <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-400 border border-slate-700">
                Closed
              </span>
            )}
          </div>
          <span className="flex items-center gap-1.5">`;

  if (res.includes(targetCampusLabel)) {
    res = res.replace(targetCampusLabel, replCampusLabel);
  }

  // Update roles count text
  const targetRolesCount = `<div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-300">Roles</span>
            <span className="text-slate-400">
              {openRoles.length} open{filledRoles > 0 ? \` · \${filledRoles} filled\` : ''}
            </span>
          </div>`;

  const replRolesCount = `<div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-300">Roles</span>
            <span className="text-slate-400">
              {!isProjectOpen
                ? 'Project Closed'
                : \`\${openRoles.length} open\${filledRoles > 0 ? \` · \${filledRoles} filled\` : ''}\`}
            </span>
          </div>`;

  if (res.includes(targetRolesCount)) {
    res = res.replace(targetRolesCount, replRolesCount);
  }

  return res;
});

// ----------------------------------------------------
// 5. src/components/ApplicantReviewModal.tsx
// ----------------------------------------------------
updateFile('src/components/ApplicantReviewModal.tsx', (code) => {
  let res = code;

  // Add useEffect to sync currentStatus
  const targetState = `export function ApplicantReviewModal({
  isOpen,
  onClose,
  application,
  onStatusUpdated,
}: ApplicantReviewModalProps) {
  const [isUpdating, setIsUpdating] = useState(false);`;

  const replState = `export function ApplicantReviewModal({
  isOpen,
  onClose,
  application,
  onStatusUpdated,
}: ApplicantReviewModalProps & { onStatusUpdated: (newStatus: ApplicationStatus) => void }) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<ApplicationStatus>(application?.status || 'Pending');

  React.useEffect(() => {
    if (application?.status) {
      setCurrentStatus(application.status);
    }
  }, [application?.status]);`;

  if (res.includes(targetState)) {
    res = res.replace(targetState, replState);
  }

  // Update handleUpdateStatus to immediately set currentStatus
  const targetHandleUpdate = `  const handleUpdateStatus = async (status: ApplicationStatus) => {
    try {
      setIsUpdating(true);
      await dataService.updateApplicationStatus(application.id, status);
      onStatusUpdated();
    } catch (err: unknown) {
      alert(\`Error updating status: \${err instanceof Error ? err.message : 'Unknown error'}\`);
    } finally {
      setIsUpdating(false);
    }
  };`;

  const replHandleUpdate = `  const handleUpdateStatus = async (status: ApplicationStatus) => {
    try {
      setIsUpdating(true);
      await dataService.updateApplicationStatus(application.id, status);
      setCurrentStatus(status);
      onStatusUpdated(status);
    } catch (err: unknown) {
      alert(\`Error updating status: \${err instanceof Error ? err.message : 'Unknown error'}\`);
    } finally {
      setIsUpdating(false);
    }
  };`;

  if (res.includes(targetHandleUpdate)) {
    res = res.replace(targetHandleUpdate, replHandleUpdate);
  }

  // Update isAccepted check to use currentStatus
  const targetIsAccepted = `  const isAccepted = application.status === 'Accepted';`;
  const replIsAccepted = `  const isAccepted = currentStatus === 'Accepted';`;
  if (res.includes(targetIsAccepted)) {
    res = res.replace(targetIsAccepted, replIsAccepted);
  }

  // Update status badge to use currentStatus
  const targetBadge = `              <span
                className={\`text-xs font-bold px-2.5 py-0.5 rounded-full border \${
                  application.status === 'Accepted'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : application.status === 'Shortlisted'
                    ? 'bg-sky-500/10 text-sky-300 border-sky-500/30'
                    : application.status === 'Declined'
                    ? 'bg-slate-800 text-slate-400 border-slate-700'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }\`}
              >
                {application.status}
              </span>`;

  const replBadge = `              <span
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

  if (res.includes(targetBadge)) {
    res = res.replace(targetBadge, replBadge);
  }

  // Update decision action buttons disabled states
  const targetButtons = `            <button
              type="button"
              disabled={isUpdating || application.status === 'Shortlisted'}
              onClick={() => handleUpdateStatus('Shortlisted')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/10 text-sky-300 border border-sky-500/30 hover:bg-sky-500/20 text-xs font-bold transition-all disabled:opacity-50"
            >
              <Bookmark className="w-3.5 h-3.5" />
              Shortlist
            </button>
            <button
              type="button"
              disabled={isUpdating || application.status === 'Declined'}
              onClick={() => handleUpdateStatus('Declined')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 text-xs font-bold border border-slate-700 hover:border-rose-500/30 transition-all disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              Decline
            </button>
            <button
              type="button"
              disabled={isUpdating || application.status === 'Accepted'}
              onClick={() => handleUpdateStatus('Accepted')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all disabled:opacity-50"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Accept Candidate
            </button>`;

  const replButtons = `            <button
              type="button"
              disabled={isUpdating || currentStatus === 'Shortlisted'}
              onClick={() => handleUpdateStatus('Shortlisted')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/10 text-sky-300 border border-sky-500/30 hover:bg-sky-500/20 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {currentStatus === 'Shortlisted' ? 'Shortlisted' : 'Shortlist'}
            </button>
            <button
              type="button"
              disabled={isUpdating || currentStatus === 'Declined'}
              onClick={() => handleUpdateStatus('Declined')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 text-xs font-bold border border-slate-700 hover:border-rose-500/30 transition-all disabled:opacity-50 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              {currentStatus === 'Declined' ? 'Declined' : 'Decline'}
            </button>
            <button
              type="button"
              disabled={isUpdating || currentStatus === 'Accepted'}
              onClick={() => handleUpdateStatus('Accepted')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/40 transition-all disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              {currentStatus === 'Accepted' ? 'Accepted' : 'Accept Candidate'}
            </button>`;

  if (res.includes(targetButtons)) {
    res = res.replace(targetButtons, replButtons);
  }

  return res;
});

// ----------------------------------------------------
// 6. src/app/dashboard/page.tsx
// ----------------------------------------------------
updateFile('src/app/dashboard/page.tsx', (code) => {
  let res = code;

  // Import Trash2 and Undo2
  if (!res.includes('Trash2')) {
    res = res.replace(
      "  GraduationCap,\n} from 'lucide-react';",
      "  GraduationCap,\n  Trash2,\n  Undo2,\n} from 'lucide-react';"
    );
  }

  // Add projectToDelete and applicationToWithdraw state
  const targetDashState = `  // Review modal state
  const [selectedApplication, setSelectedApplication] = useState<ApplicationWithDetails | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);`;

  const replDashState = `  // Review modal state
  const [selectedApplication, setSelectedApplication] = useState<ApplicationWithDetails | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Deletion and Withdrawal confirmation modal state
  const [projectToDelete, setProjectToDelete] = useState<ProjectWithRoles | null>(null);
  const [applicationToWithdraw, setApplicationToWithdraw] = useState<ApplicationWithDetails | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);`;

  if (res.includes(targetDashState)) {
    res = res.replace(targetDashState, replDashState);
  }

  // Add handleDeleteProject and handleWithdrawApplication
  const targetToggleFuncs = `  const handleToggleProjectStatus = async (projectId: string, currentStatus: ProjectStatus) => {`;
  const replToggleFuncs = `  const handleDeleteProject = async (projectId: string) => {
    try {
      setIsActionLoading(true);
      await dataService.deleteProject(projectId);
      setProjectToDelete(null);
      await loadDashboardData();
    } catch (err) {
      console.error('Failed to delete project:', err);
      alert('Failed to delete project. Please try again.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleWithdrawApplication = async (applicationId: string) => {
    try {
      setIsActionLoading(true);
      await dataService.withdrawApplication(applicationId);
      setApplicationToWithdraw(null);
      await loadDashboardData();
    } catch (err) {
      console.error('Failed to withdraw application:', err);
      alert('Failed to withdraw application. Please try again.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleToggleProjectStatus = async (projectId: string, currentStatus: ProjectStatus) => {`;

  if (res.includes(targetToggleFuncs)) {
    res = res.replace(targetToggleFuncs, replToggleFuncs);
  }

  // In My Postings list, add Delete Project button to each project card
  const targetProjectHeaderBtns = `<button
                          type="button"
                          onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
                          className={\`text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors cursor-pointer \${
                            proj.status === 'Open'
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-800/60 hover:bg-emerald-900/60'
                              : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                          }\`}
                        >
                          {proj.status === 'Open' ? '● Open (Click to Close)' : '○ Closed (Click to Reopen)'}
                        </button>
                      </div>`;

  const replProjectHeaderBtns = `<div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleProjectStatus(proj.id, proj.status)}
                            className={\`text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors cursor-pointer \${
                              proj.status === 'Open'
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/60 hover:bg-emerald-900/60'
                                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                            }\`}
                          >
                            {proj.status === 'Open' ? '● Open (Click to Close)' : '○ Closed (Click to Reopen)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setProjectToDelete(proj)}
                            title="Delete project"
                            className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/60 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>`;

  if (res.includes(targetProjectHeaderBtns)) {
    res = res.replace(targetProjectHeaderBtns, replProjectHeaderBtns);
  }

  // In My Applications Submitted, add Withdraw button for Pending applications
  const targetAppStatusBadge = `<div className="flex items-center gap-3 shrink-0">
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
                      </span>
                    </div>`;

  const replAppStatusBadge = `<div className="flex items-center gap-2 shrink-0">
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
                      </span>
                      {app.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => setApplicationToWithdraw(app)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-700 hover:border-rose-800 bg-[#0c1427] hover:bg-rose-950/40 text-slate-400 hover:text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Undo2 className="w-3 h-3" />
                          Withdraw
                        </button>
                      )}
                    </div>`;

  if (res.includes(targetAppStatusBadge)) {
    res = res.replace(targetAppStatusBadge, replAppStatusBadge);
  }

  // Update Review Modal callback and add Delete & Withdraw modals
  const targetReviewModalCall = `      {/* Review Modal */}
      <ApplicantReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        application={selectedApplication}
        onStatusUpdated={loadDashboardData}
      />`;

  const replReviewModalCall = `      {/* Review Modal */}
      <ApplicantReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        application={selectedApplication}
        onStatusUpdated={(newStatus) => {
          if (selectedApplication) {
            setSelectedApplication({ ...selectedApplication, status: newStatus });
          }
          loadDashboardData();
        }}
      />

      {/* Delete Project Confirmation Modal */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0f172a] rounded-3xl max-w-md w-full border border-rose-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-950 text-rose-400 border border-rose-800/80 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Delete Project?</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Are you sure you want to delete <strong className="text-white">&ldquo;{projectToDelete.title}&rdquo;</strong>? This will permanently remove all positions and applicant history associated with this project.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => setProjectToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => handleDeleteProject(projectToDelete.id)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-950/50 transition-all cursor-pointer"
              >
                {isActionLoading ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Application Confirmation Modal */}
      {applicationToWithdraw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#0f172a] rounded-3xl max-w-md w-full border border-amber-900/60 p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-950 text-amber-400 border border-amber-800/80 flex items-center justify-center">
              <Undo2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Withdraw Application?</h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Withdraw your application for <strong className="text-white">&ldquo;{applicationToWithdraw.role?.role_title}&rdquo;</strong> in <strong className="text-white">{applicationToWithdraw.project?.title}</strong>? You can apply again later if the role is still open.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => setApplicationToWithdraw(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => handleWithdrawApplication(applicationToWithdraw.id)}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-black text-xs font-extrabold shadow-lg shadow-amber-950/50 transition-all cursor-pointer"
              >
                {isActionLoading ? 'Withdrawing...' : 'Confirm Withdrawal'}
              </button>
            </div>
          </div>
        </div>
      )}`;

  if (res.includes(targetReviewModalCall)) {
    res = res.replace(targetReviewModalCall, replReviewModalCall);
  }

  return res;
});
