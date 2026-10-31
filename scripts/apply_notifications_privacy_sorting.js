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
// 1. src/types/database.ts
// Add ApplicationMessage
// ====================================================
updateFile('src/types/database.ts', (code) => {
  let res = code;

  if (!res.includes('export interface ApplicationMessage')) {
    const target = `export interface ApplicationWithDetails extends Application {
  role?: RoleNeeded;
  project?: Project;
  applicant?: Profile;
}`;

    const repl = `export interface ApplicationWithDetails extends Application {
  role?: RoleNeeded;
  project?: Project;
  applicant?: Profile;
}

export interface ApplicationMessage {
  id: string;
  application_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender?: Profile;
}`;

    res = res.replace(target, repl);
  }

  return res;
});

// ====================================================
// 2. src/lib/supabaseClient.ts
// Add ApplicationMessage storage, messaging methods, and Resend notification triggers
// ====================================================
updateFile('src/lib/supabaseClient.ts', (code) => {
  let res = code;

  // Import ApplicationMessage
  if (!res.includes('ApplicationMessage,')) {
    res = res.replace(
      "import { Project, RoleNeeded, Application, Profile, Invitation, ProjectStatus, RoleStatus, ApplicationStatus, University, ApplicationWithDetails, ProjectWithRoles } from '@/types/database';",
      "import { Project, RoleNeeded, Application, Profile, Invitation, ProjectStatus, RoleStatus, ApplicationStatus, University, ApplicationWithDetails, ProjectWithRoles, ApplicationMessage } from '@/types/database';"
    );
  }

  // Add STORAGE_KEY_APP_MESSAGES
  if (!res.includes('STORAGE_KEY_APP_MESSAGES')) {
    res = res.replace(
      "const STORAGE_KEY_INVITATIONS = 'skillforge_invitations';",
      "const STORAGE_KEY_INVITATIONS = 'skillforge_invitations';\nconst STORAGE_KEY_APP_MESSAGES = 'skillforge_app_messages';"
    );
  }

  // In submitApplication, trigger Resend notification
  const targetSubmitEnd = `      if (error) {
        if (error.code === '23505') {
          throw new Error('You have already applied for this role.');
        }
        throw error;
      }
      return data;
    }`;

  const replSubmitEnd = `      if (error) {
        if (error.code === '23505') {
          throw new Error('You have already applied for this role.');
        }
        throw error;
      }

      // Bug #9b: Trigger email notification to project creator
      try {
        const { data: creatorData } = await supabase
          .from('organizations_or_projects')
          .select('title, creator:profiles(full_name, college_email)')
          .eq('id', parentProject.id)
          .single();

        const { data: applicantProfile } = await supabase
          .from('profiles')
          .select('full_name, major, university:universities(name, short_name)')
          .eq('id', applicantId)
          .single();

        const cProf = (creatorData?.creator as any);
        if (cProf?.college_email) {
          fetch('/api/notifications/application', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'application_submitted',
              creatorEmail: cProf.college_email,
              creatorName: cProf.full_name,
              applicantName: applicantProfile?.full_name || 'A student',
              applicantUniversity: applicantProfile?.university?.name || 'Campus Member',
              applicantMajor: applicantProfile?.major || 'Undergraduate',
              roleTitle: roleData.role_title,
              projectTitle: creatorData?.title || 'Campus Project',
              pitchPreview: message.slice(0, 150),
              applicationId: data.id,
            }),
          }).catch((e) => console.warn('Notification dispatch error:', e));
        }
      } catch (notifErr) {
        console.warn('Could not dispatch application notification:', notifErr);
      }

      return data;
    }`;

  if (res.includes(targetSubmitEnd)) {
    res = res.replace(targetSubmitEnd, replSubmitEnd);
  }

  // In updateApplicationStatus, trigger Resend notification to applicant
  const targetUpdateAppStatus = `      // Bug #3: When a creator sets an application's status to 'Accepted', automatically update the parent role to 'Filled'
      if (status === 'Accepted' && updatedApp?.role_id) {
        const { error: roleErr } = await supabase
          .from('roles_needed')
          .update({ status: 'Filled' })
          .eq('id', updatedApp.role_id);
        if (roleErr) console.error('Error filling role on acceptance:', roleErr);
      }
      return;
    }`;

  const replUpdateAppStatus = `      // Bug #3: When a creator sets an application's status to 'Accepted', automatically update the parent role to 'Filled'
      if (status === 'Accepted' && updatedApp?.role_id) {
        const { error: roleErr } = await supabase
          .from('roles_needed')
          .update({ status: 'Filled' })
          .eq('id', updatedApp.role_id);
        if (roleErr) console.error('Error filling role on acceptance:', roleErr);
      }

      // Bug #9b: Trigger email notification to applicant
      try {
        const { data: appDetails } = await supabase
          .from('applications')
          .select('applicant:profiles(full_name, college_email), role:roles_needed(role_title, project:organizations_or_projects(title, creator:profiles(full_name)))')
          .eq('id', applicationId)
          .single();

        const applicant = (appDetails?.applicant as any);
        const role = (appDetails?.role as any);
        const project = role?.project;

        if (applicant?.college_email) {
          fetch('/api/notifications/application', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'status_updated',
              applicantEmail: applicant.college_email,
              applicantName: applicant.full_name,
              roleTitle: role?.role_title || 'Project Role',
              projectTitle: project?.title || 'Campus Project',
              status,
              projectLeadName: project?.creator?.full_name || 'Project Lead',
            }),
          }).catch((e) => console.warn('Status notification error:', e));
        }
      } catch (notifErr) {
        console.warn('Could not dispatch status update notification:', notifErr);
      }

      return;
    }`;

  if (res.includes(targetUpdateAppStatus)) {
    res = res.replace(targetUpdateAppStatus, replUpdateAppStatus);
  }

  // Add getApplicationMessages and sendApplicationMessage to dataService
  if (!res.includes('getApplicationMessages')) {
    const messagingMethods = `
  async getApplicationMessages(applicationId: string): Promise<ApplicationMessage[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('application_messages')
          .select('*, sender:profiles(id, full_name, college_email)')
          .eq('application_id', applicationId)
          .order('created_at', { ascending: true });
        if (!error && data) return data;
      } catch (err) {
        // Fallback to local storage if table is not yet created
      }
    }

    const all = getLocalItem<ApplicationMessage[]>(STORAGE_KEY_APP_MESSAGES, []);
    return all.filter((m) => m.application_id === applicationId);
  },

  async sendApplicationMessage(
    applicationId: string,
    senderId: string,
    content: string
  ): Promise<ApplicationMessage> {
    const newMsg: ApplicationMessage = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : \`msg-\${Date.now()}\`,
      application_id: applicationId,
      sender_id: senderId,
      content,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('application_messages')
          .insert({
            application_id: applicationId,
            sender_id: senderId,
            content,
          })
          .select('*, sender:profiles(id, full_name, college_email)')
          .single();

        if (!error && data) return data;
      } catch (err) {
        // Fallback to local storage
      }
    }

    const all = getLocalItem<ApplicationMessage[]>(STORAGE_KEY_APP_MESSAGES, []);
    all.push(newMsg);
    setLocalItem(STORAGE_KEY_APP_MESSAGES, all);
    return newMsg;
  },
`;

    res = res.replace(
      "  // --- INVITATION METHODS ---",
      `${messagingMethods}\n  // --- INVITATION METHODS ---`
    );
  }

  return res;
});

// ====================================================
// 3. src/app/layout.tsx
// Fix Bounty Board link, add /about, /privacy, /terms, /settings
// ====================================================
updateFile('src/app/layout.tsx', (code) => {
  let res = code;

  const targetFooter = `        <footer className="border-t border-[#1e2d4a] bg-[#0a1020] py-8 text-xs text-slate-400 mt-auto">
          <div className="container mx-auto px-4 max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-sm shadow-indigo-500/20">
                <NextNIcon className="w-3.5 h-3.5" />
              </div>
              <span className="font-extrabold text-white tracking-tight">SkillForge</span>
              <span className="text-slate-400">
                — Campus Talent & Project Matching Platform
              </span>
            </div>
            <div className="flex items-center gap-6">
              <Link href="/" className="hover:text-white transition-colors">
                Bounty Board
              </Link>
              <Link href="/projects/create" className="hover:text-white transition-colors">
                Post Recruitment
              </Link>
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Dashboard
              </Link>
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-emerald-400 font-semibold text-emerald-500 transition-colors"
              >
                Powered by Supabase
              </a>
            </div>
          </div>
        </footer>`;

  const replFooter = `        <footer className="border-t border-[#1e2d4a] bg-[#0a1020] py-10 text-xs text-slate-400 mt-auto">
          <div className="container mx-auto px-4 max-w-6xl space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-blue-600/30">
                  <NextNIcon className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold text-white tracking-tight text-sm">SkillForge</span>
                  <span className="text-slate-400 ml-2 hidden sm:inline">
                    — Indonesian Campus Talent & Project Matching
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs">
                <Link href="/" className="hover:text-sky-400 transition-colors">
                  Projects Board
                </Link>
                <Link href="/talent" className="hover:text-sky-400 transition-colors">
                  Find Workmates
                </Link>
                <Link href="/projects/create" className="hover:text-sky-400 transition-colors">
                  Post Recruitment
                </Link>
                <Link href="/dashboard" className="hover:text-sky-400 transition-colors">
                  Dashboard
                </Link>
                <Link href="/about" className="hover:text-sky-400 transition-colors">
                  About
                </Link>
                <Link href="/privacy" className="hover:text-sky-400 transition-colors">
                  Privacy Policy
                </Link>
                <Link href="/terms" className="hover:text-sky-400 transition-colors">
                  Terms
                </Link>
                <Link href="/settings" className="hover:text-sky-400 transition-colors">
                  Settings
                </Link>
              </div>
            </div>
            <div className="border-t border-[#1e2d4a]/60 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
              <p>&copy; {new Date().getFullYear()} SkillForge Campus Network. All rights reserved.</p>
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-emerald-400 font-semibold text-emerald-400/90 transition-colors"
              >
                Powered by Supabase
              </a>
            </div>
          </div>
        </footer>`;

  if (res.includes(targetFooter)) {
    res = res.replace(targetFooter, replFooter);
  }

  return res;
});

// ====================================================
// 4. src/app/dashboard/page.tsx
// Remove raw lead email banner, add ApplicationMessageDrawer
// ====================================================
updateFile('src/app/dashboard/page.tsx', (code) => {
  let res = code;

  // Import ApplicationMessageDrawer and MessageSquare
  if (!res.includes('ApplicationMessageDrawer')) {
    res = res.replace(
      "import { ApplicantReviewModal } from '@/components/ApplicantReviewModal';",
      "import { ApplicantReviewModal } from '@/components/ApplicantReviewModal';\nimport { ApplicationMessageDrawer } from '@/components/ApplicationMessageDrawer';"
    );
    res = res.replace(
      "  GraduationCap,\n  Trash2,\n  Undo2,\n} from 'lucide-react';",
      "  GraduationCap,\n  Trash2,\n  Undo2,\n  MessageSquare,\n} from 'lucide-react';"
    );
  }

  // Add message drawer state
  const targetState = `  // Deletion and Withdrawal confirmation modal state
  const [projectToDelete, setProjectToDelete] = useState<ProjectWithRoles | null>(null);
  const [applicationToWithdraw, setApplicationToWithdraw] = useState<ApplicationWithDetails | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);`;

  const replState = `  // Deletion and Withdrawal confirmation modal state
  const [projectToDelete, setProjectToDelete] = useState<ProjectWithRoles | null>(null);
  const [applicationToWithdraw, setApplicationToWithdraw] = useState<ApplicationWithDetails | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Application Messaging Drawer state
  const [activeMessageApp, setActiveMessageApp] = useState<ApplicationWithDetails | null>(null);
  const [isMessageDrawerOpen, setIsMessageDrawerOpen] = useState(false);`;

  if (res.includes(targetState)) {
    res = res.replace(targetState, replState);
  }

  // In Incoming Candidates list, add Message Applicant button if Shortlisted or Accepted
  const targetIncomingActions = `{/* Instant WhatsApp Hand-off button if Accepted */}
                      {app.status === 'Accepted' && app.applicant?.whatsapp_number && (
                        <a
                          href={getWhatsAppChatUrl(
                            app.applicant.whatsapp_number,
                            \`Hi \${app.applicant.full_name}! We accepted your application for \${app.role?.role_title} in \${app.project?.title} on SkillForge!\`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition-all"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}`;

  const replIncomingActions = `{/* Instant WhatsApp Hand-off button if Accepted */}
                      {app.status === 'Accepted' && app.applicant?.whatsapp_number && (
                        <a
                          href={getWhatsAppChatUrl(
                            app.applicant.whatsapp_number,
                            \`Hi \${app.applicant.full_name}! We accepted your application for \${app.role?.role_title} in \${app.project?.title} on SkillForge!\`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/30 transition-all"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      {/* In-app Message Drawer button if Shortlisted or Accepted */}
                      {(app.status === 'Accepted' || app.status === 'Shortlisted') && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveMessageApp(app);
                            setIsMessageDrawerOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/30 text-xs font-bold transition-all cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Thread</span>
                        </button>
                      )}`;

  if (res.includes(targetIncomingActions)) {
    res = res.replace(targetIncomingActions, replIncomingActions);
  }

  // In My Submitted Applications, REPLACE RAW EMAIL BANNER with privacy-safe thread button
  const targetRawEmailBanner = `{/* Unlocked Contact Details for Accepted Student */}
                      {isAccepted && (
                        <div className="mt-3 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 text-emerald-300 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Accepted! Connect with your project lead:</span>
                          </div>
                          {creatorWhatsApp ? (
                            <a
                              href={creatorWhatsApp}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition-all"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              Chat Lead on WhatsApp
                            </a>
                          ) : (
                            <span className="text-slate-200 font-semibold">
                              Lead Email: {creator?.college_email || 'Contact on Campus'}
                            </span>
                          )}
                        </div>
                      )}`;

  const replRawEmailBanner = `{/* Privacy-Safe Contact Channel & In-App Message Thread for Accepted/Shortlisted Candidate */}
                      {(isAccepted || app.status === 'Shortlisted') && (
                        <div className="mt-3 p-3 rounded-xl bg-sf-inset border border-[#1e2d4a] flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2 text-sky-300 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>{isAccepted ? 'Accepted! Coordinate with your project lead:' : 'Shortlisted! Open candidate thread:'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {isAccepted && creatorWhatsApp && (
                              <a
                                href={creatorWhatsApp}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition-all"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMessageApp(app);
                                setIsMessageDrawerOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md shadow-sky-600/30 transition-all cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Open Team Thread
                            </button>
                          </div>
                        </div>
                      )}`;

  if (res.includes(targetRawEmailBanner)) {
    res = res.replace(targetRawEmailBanner, replRawEmailBanner);
  }

  // Render ApplicationMessageDrawer at the end of DashboardPage
  const targetReviewModal = `      {/* Review Modal */}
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
      />`;

  const replReviewModal = `      {/* Review Modal */}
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

      {/* In-App Application Message Drawer */}
      <ApplicationMessageDrawer
        isOpen={isMessageDrawerOpen}
        onClose={() => {
          setIsMessageDrawerOpen(false);
          setActiveMessageApp(null);
        }}
        application={activeMessageApp}
      />`;

  if (res.includes(targetReviewModal)) {
    res = res.replace(targetReviewModal, replReviewModal);
  }

  return res;
});

// ====================================================
// 5. src/components/ApplicantReviewModal.tsx
// Remove raw email leak, add Thread Drawer button
// ====================================================
updateFile('src/components/ApplicantReviewModal.tsx', (code) => {
  let res = code;

  // Replace raw email fallback with in-app thread hint
  const targetEmailLeak = `                ) : (
                  <span className="text-xs text-slate-300">
                    Email: <strong className="text-white">{applicant?.college_email || 'Verified Student'}</strong>
                  </span>
                )}`;

  const replEmailLeak = `                ) : (
                  <span className="text-xs text-slate-300">
                    Direct Contact: <strong className="text-white">Active in Team Thread & WhatsApp</strong>
                  </span>
                )}`;

  if (res.includes(targetEmailLeak)) {
    res = res.replace(targetEmailLeak, replEmailLeak);
  }

  return res;
});

// ====================================================
// 6. src/app/page.tsx
// Add Sort dropdown: Best Skill Match, Newest First, Most Open Roles
// ====================================================
updateFile('src/app/page.tsx', (code) => {
  let res = code;

  // Add sortBy state
  const targetFilterStates = `  const [selectedCampusScope, setSelectedCampusScope] = useState<'my-campus' | 'cross-campus' | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyMyMatches, setOnlyMyMatches] = useState(false);`;

  const replFilterStates = `  const [selectedCampusScope, setSelectedCampusScope] = useState<'my-campus' | 'cross-campus' | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyMyMatches, setOnlyMyMatches] = useState(false);
  const [sortBy, setSortBy] = useState<'match' | 'newest' | 'roles'>('newest');`;

  if (res.includes(targetFilterStates)) {
    res = res.replace(targetFilterStates, replFilterStates);
  }

  // Update filteredProjects sorting
  const targetFilterEnd = `      return true;
    });
  }, [projects, selectedCampusScope, userUnivId, searchQuery, selectedCategory, selectedSkill, onlyMyMatches, userSkills]);`;

  const replFilterEnd = `      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'roles') {
        const aOpen = a.status === 'Open' ? a.roles.filter((r) => r.status === 'Open').length : 0;
        const bOpen = b.status === 'Open' ? b.roles.filter((r) => r.status === 'Open').length : 0;
        return bOpen - aOpen;
      }
      if (sortBy === 'match') {
        const maxScoreA = Math.max(
          0,
          ...a.roles
            .filter((r) => r.status === 'Open')
            .map((r) => calculateSkillMatch(userSkills, r.required_skills).scorePercentage)
        );
        const maxScoreB = Math.max(
          0,
          ...b.roles
            .filter((r) => r.status === 'Open')
            .map((r) => calculateSkillMatch(userSkills, r.required_skills).scorePercentage)
        );
        return maxScoreB - maxScoreA;
      }
      return 0;
    });
  }, [projects, selectedCampusScope, userUnivId, searchQuery, selectedCategory, selectedSkill, onlyMyMatches, userSkills, sortBy]);`;

  if (res.includes(targetFilterEnd)) {
    res = res.replace(targetFilterEnd, replFilterEnd);
  }

  // Add Sort dropdown to filter controls
  const targetFilterUI = `              {/* Skill dropdown filter */}
              <select
                id="skill-filter"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-xl border border-sf-border bg-sf-inset px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="All">All Required Skills</option>
                {POPULAR_CAMPUS_SKILLS.slice(0, 15).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <label htmlFor="skill-filter" className="sr-only">Filter by required skill</label>`;

  const replFilterUI = `              {/* Skill dropdown filter */}
              <select
                id="skill-filter"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-xl border border-sf-border bg-sf-inset px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="All">All Required Skills</option>
                {POPULAR_CAMPUS_SKILLS.slice(0, 15).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <label htmlFor="skill-filter" className="sr-only">Filter by required skill</label>

              {/* Sorting dropdown */}
              <select
                id="sort-projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full min-w-0 max-w-full rounded-xl border border-sky-800/80 bg-sky-950/40 px-3 py-1.5 text-xs font-bold text-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="newest">⚡ Sort: Newest First</option>
                <option value="match">🎯 Sort: Best Skill Match</option>
                <option value="roles">🔥 Sort: Most Open Roles</option>
              </select>
              <label htmlFor="sort-projects" className="sr-only">Sort projects</label>`;

  if (res.includes(targetFilterUI)) {
    res = res.replace(targetFilterUI, replFilterUI);
  }

  return res;
});

// ====================================================
// 7. src/app/talent/page.tsx
// Add sorting by Skill Match, Recently Joined, and University
// ====================================================
updateFile('src/app/talent/page.tsx', (code) => {
  let res = code;

  // Add sortBy state
  const targetTalentStates = `  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUniv, setSelectedUniv] = useState<string>('my-campus');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);`;

  const replTalentStates = `  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUniv, setSelectedUniv] = useState<string>('my-campus');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<'match' | 'recent' | 'university'>('recent');`;

  if (res.includes(targetTalentStates)) {
    res = res.replace(targetTalentStates, replTalentStates);
  }

  // Update filteredTalents sorting
  const targetTalentEnd = `      return true;
    });
  }, [allTalents, currentUserUnivId, selectedUniv, onlyAvailable, selectedSkill, searchQuery]);`;

  const replTalentEnd = `      return true;
    }).sort((a, b) => {
      if (sortBy === 'recent') {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      }
      if (sortBy === 'university') {
        const nameA = a.university?.name || a.university_id || '';
        const nameB = b.university?.name || b.university_id || '';
        return nameA.localeCompare(nameB);
      }
      if (sortBy === 'match') {
        const viewerSkills = profile?.skill_tags || [];
        const overlapA = a.skill_tags?.filter((s) => viewerSkills.includes(s)).length || 0;
        const overlapB = b.skill_tags?.filter((s) => viewerSkills.includes(s)).length || 0;
        return overlapB - overlapA;
      }
      return 0;
    });
  }, [allTalents, currentUserUnivId, selectedUniv, onlyAvailable, selectedSkill, searchQuery, sortBy, profile?.skill_tags]);`;

  if (res.includes(targetTalentEnd)) {
    res = res.replace(targetTalentEnd, replTalentEnd);
  }

  // Add Sort dropdown to talent filter controls
  const targetTalentFilterUI = `              <select
                id="talent-skill-filter"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-xl border border-[#1e2d4a] bg-[#0c1427] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="All">All Skill Tags</option>
                {POPULAR_CAMPUS_SKILLS.slice(0, 20).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <label htmlFor="talent-skill-filter" className="sr-only">Filter by skill</label>`;

  const replTalentFilterUI = `              <select
                id="talent-skill-filter"
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="w-full min-w-0 max-w-full rounded-xl border border-[#1e2d4a] bg-[#0c1427] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="All">All Skill Tags</option>
                {POPULAR_CAMPUS_SKILLS.slice(0, 20).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <label htmlFor="talent-skill-filter" className="sr-only">Filter by skill</label>

              {/* Sorting dropdown */}
              <select
                id="talent-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full min-w-0 max-w-full rounded-xl border border-sky-800/80 bg-sky-950/40 px-3 py-1.5 text-xs font-bold text-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-500 sm:w-auto"
              >
                <option value="recent">⚡ Sort: Recently Joined</option>
                <option value="match">🎯 Sort: Best Skill Overlap</option>
                <option value="university">🏛️ Sort: By University</option>
              </select>
              <label htmlFor="talent-sort" className="sr-only">Sort candidates</label>`;

  if (res.includes(targetTalentFilterUI)) {
    res = res.replace(targetTalentFilterUI, replTalentFilterUI);
  }

  return res;
});
