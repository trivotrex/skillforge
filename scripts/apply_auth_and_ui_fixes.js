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
// 1. src/lib/universities.ts
// Add DISPOSABLE_EMAIL_DOMAINS, isDisposableEmail, and validateCampusEmail
// ====================================================
updateFile('src/lib/universities.ts', (code) => {
  let res = code;

  if (!res.includes('DISPOSABLE_EMAIL_DOMAINS')) {
    const disposableCode = `export const DISPOSABLE_EMAIL_DOMAINS = [
  'guerrillamail.com',
  'guerrillamailblock.com',
  'sharklasers.com',
  'grr.la',
  'guerrillamail.biz',
  'guerrillamail.org',
  'guerrillamail.de',
  'spam4.me',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
  'dispostable.com',
  'throwawaymail.com',
  'fakeinbox.com',
  'trashmail.com',
  'temp-mail.org',
];

export function isDisposableEmail(domainOrEmail: string): boolean {
  if (!domainOrEmail) return false;
  const domain = domainOrEmail.includes('@')
    ? domainOrEmail.split('@')[1].toLowerCase().trim()
    : domainOrEmail.toLowerCase().trim();
  return DISPOSABLE_EMAIL_DOMAINS.some(
    (d) => domain === d || domain.endsWith(\`.\${d}\`)
  );
}

export function validateCampusEmail(email: string): {
  isValid: boolean;
  error?: string;
  university?: University | null;
} {
  if (!email || !email.includes('@')) {
    return { isValid: false, error: 'Please enter a valid email address.' };
  }
  const parts = email.split('@');
  const domain = parts[1]?.toLowerCase().trim();
  if (!domain) {
    return { isValid: false, error: 'Invalid email domain.' };
  }

  if (isDisposableEmail(domain)) {
    return {
      isValid: false,
      error: 'Disposable email providers (e.g., guerrillamail.com, sharklasers.com) are strictly prohibited. Please use your official university or academic email.',
    };
  }

  const univ = resolveUniversityByEmail(email);
  const hasAcademic = hasAcademicTLD(domain);

  if (!univ && !hasAcademic) {
    return {
      isValid: false,
      error: 'Please register with an authorized campus email domain (e.g. .ac.id, .edu, or a recognized university address).',
    };
  }

  return { isValid: true, university: univ };
}
`;
    // Insert after imports or at top of exports
    res = res.replace(
      "import { University } from '@/types/database';",
      `import { University } from '@/types/database';\n\n${disposableCode}`
    );
  }

  return res;
});

// ====================================================
// 2. src/app/api/verify-university/route.ts
// Add disposable domain block with 400 response
// ====================================================
updateFile('src/app/api/verify-university/route.ts', (code) => {
  let res = code;

  // Import isDisposableEmail
  if (!res.includes('isDisposableEmail')) {
    res = res.replace(
      "import { verifyUniversityLive, PRESEEDED_UNIVERSITIES } from '@/lib/universities';",
      "import { verifyUniversityLive, PRESEEDED_UNIVERSITIES, isDisposableEmail } from '@/lib/universities';"
    );
  }

  const targetCheck = `    if (!domain && !name) {
      return NextResponse.json(
        {
          isReal: false,
          institutionName: 'Unknown',
          domain: '',
          confidence: 'unverified_commercial',
          message: 'Please enter your institution name or campus email domain.',
        },
        { status: 400 }
      );
    }`;

  const replCheck = `    if (!domain && !name) {
      return NextResponse.json(
        {
          isReal: false,
          institutionName: 'Unknown',
          domain: '',
          confidence: 'unverified_commercial',
          message: 'Please enter your institution name or campus email domain.',
        },
        { status: 400 }
      );
    }

    // Explicitly block disposable email providers
    if (domain && isDisposableEmail(domain)) {
      return NextResponse.json(
        {
          isReal: false,
          institutionName: 'Blocked Disposable Email Provider',
          domain,
          confidence: 'unverified_commercial',
          message: 'Disposable email providers (e.g., guerrillamail.com, sharklasers.com) are strictly prohibited on SkillForge. Please use your academic email.',
        },
        { status: 400 }
      );
    }`;

  if (res.includes(targetCheck)) {
    res = res.replace(targetCheck, replCheck);
  }

  return res;
});

// ====================================================
// 3. src/context/AuthContext.tsx
// Add isLoadingProfile, validateCampusEmail, OTP profile return, and flicker-free needsOnboarding
// ====================================================
updateFile('src/context/AuthContext.tsx', (code) => {
  let res = code;

  // Import validateCampusEmail
  if (!res.includes('validateCampusEmail')) {
    res = res.replace(
      "import { resolveUniversityByEmail } from '@/lib/universities';",
      "import { resolveUniversityByEmail, validateCampusEmail } from '@/lib/universities';"
    );
  }

  // Add isLoadingProfile to AuthContextType
  const targetType = `  isLoading: boolean;
  isConfigured: boolean;
  needsOnboarding: boolean;
  signIn: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password?: string, fullName?: string) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; message?: string }>;
  sendOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (email: string, token: string) => Promise<{ success: boolean; error?: string }>;`;

  const replType = `  isLoading: boolean;
  isLoadingProfile: boolean;
  isConfigured: boolean;
  needsOnboarding: boolean;
  signIn: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password?: string, fullName?: string) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; message?: string }>;
  sendOtp: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOtp: (email: string, token: string) => Promise<{ success: boolean; error?: string; profile?: Profile | null }>;`;

  if (res.includes(targetType)) {
    res = res.replace(targetType, replType);
  }

  // Add isLoadingProfile state in AuthProvider
  const targetState = `  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);`;

  const replState = `  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);`;

  if (res.includes(targetState)) {
    res = res.replace(targetState, replState);
  }

  // Update loadUserProfile to track isLoadingProfile and return profile
  const targetLoadUserProfile = `  const loadUserProfile = async (userId: string, email?: string) => {
    try {
      let prof = await dataService.getProfile(userId);
      if (!prof && email) {
        // Auto-provision profile with detected university
        const detectedUniv = resolveUniversityByEmail(email);
        prof = await dataService.upsertProfile({
          id: userId,
          college_email: email,
          full_name: email.split('@')[0],
          university_id: detectedUniv?.id,
          university: detectedUniv || undefined,
          major: '',
          cohort_year: new Date().getFullYear(),
          skill_tags: [],
          bio: '',
          portfolio_url: '',
          is_available_for_workmates: true,
        });
      }
      setProfile(prof);
    } catch (err) {
      console.error('Failed to load user profile', err);
    }
  };`;

  const replLoadUserProfile = `  const loadUserProfile = async (userId: string, email?: string): Promise<Profile | null> => {
    try {
      setIsLoadingProfile(true);
      let prof = await dataService.getProfile(userId);
      if (!prof && email) {
        // Auto-provision profile with detected university
        const detectedUniv = resolveUniversityByEmail(email);
        prof = await dataService.upsertProfile({
          id: userId,
          college_email: email,
          full_name: email.split('@')[0],
          university_id: detectedUniv?.id,
          university: detectedUniv || undefined,
          major: '',
          cohort_year: new Date().getFullYear(),
          skill_tags: [],
          bio: '',
          portfolio_url: '',
          is_available_for_workmates: true,
        });
      }
      setProfile(prof);
      return prof;
    } catch (err) {
      console.error('Failed to load user profile', err);
      return null;
    } finally {
      setIsLoadingProfile(false);
    }
  };`;

  if (res.includes(targetLoadUserProfile)) {
    res = res.replace(targetLoadUserProfile, replLoadUserProfile);
  }

  // Update sendOtp with email validation
  const targetSendOtp = `  const sendOtp = async (email: string) => {
    if (configured) {
      const { error } = await supabase.auth.signInWithOtp({`;

  const replSendOtp = `  const sendOtp = async (email: string) => {
    const validation = validateCampusEmail(email);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }

    if (configured) {
      const { error } = await supabase.auth.signInWithOtp({`;

  if (res.includes(targetSendOtp)) {
    res = res.replace(targetSendOtp, replSendOtp);
  }

  // Update verifyOtp to return profile
  const targetVerifyOtp = `      if (error) return { success: false, error: error.message };
      if (data?.user) {
        setUser({ id: data.user.id, email: data.user.email });
        await loadUserProfile(data.user.id, data.user.email);
      }
      return { success: true };
    }

    // Demo Mode: Any 6 digits works
    const detectedUniv = resolveUniversityByEmail(email);
    const newId = \`user-otp-\${Date.now()}\`;
    const newProf: Profile = {
      id: newId,
      full_name: email.split('@')[0],
      college_email: email,
      university_id: detectedUniv?.id || 'univ-campus',
      university: detectedUniv || undefined,
      major: '',
      cohort_year: new Date().getFullYear(),
      skill_tags: [],
      bio: '',
      portfolio_url: '',
      is_available_for_workmates: true,
      created_at: new Date().toISOString(),
    };
    await dataService.upsertProfile(newProf);
    setUser({ id: newId, email });
    setProfile(newProf);
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_current_user', newId);
    }
    return { success: true };`;

  const replVerifyOtp = `      if (error) return { success: false, error: error.message };
      let loadedProfile: Profile | null = null;
      if (data?.user) {
        setUser({ id: data.user.id, email: data.user.email });
        loadedProfile = await loadUserProfile(data.user.id, data.user.email);
      }
      return { success: true, profile: loadedProfile };
    }

    // Demo Mode: Any 6 digits works
    const detectedUniv = resolveUniversityByEmail(email);
    const newId = \`user-otp-\${Date.now()}\`;
    const newProf: Profile = {
      id: newId,
      full_name: email.split('@')[0],
      college_email: email,
      university_id: detectedUniv?.id || 'univ-campus',
      university: detectedUniv || undefined,
      major: '',
      cohort_year: new Date().getFullYear(),
      skill_tags: [],
      bio: '',
      portfolio_url: '',
      is_available_for_workmates: true,
      created_at: new Date().toISOString(),
    };
    await dataService.upsertProfile(newProf);
    setUser({ id: newId, email });
    setProfile(newProf);
    if (typeof window !== 'undefined') {
      localStorage.setItem('skillforge_current_user', newId);
    }
    return { success: true, profile: newProf };`;

  if (res.includes(targetVerifyOtp)) {
    res = res.replace(targetVerifyOtp, replVerifyOtp);
  }

  // Update signUp with email validation
  const targetSignUp = `  const signUp = async (email: string, password?: string, fullName?: string) => {
    const detectedUniv = resolveUniversityByEmail(email);`;

  const replSignUp = `  const signUp = async (email: string, password?: string, fullName?: string) => {
    const validation = validateCampusEmail(email);
    if (!validation.isValid) {
      return { success: false, error: validation.error };
    }
    const detectedUniv = validation.university || resolveUniversityByEmail(email);`;

  if (res.includes(targetSignUp)) {
    res = res.replace(targetSignUp, replSignUp);
  }

  // Update needsOnboarding check to suppress flicker while loading or profile loading
  const targetNeedsOnboarding = `  // Determine if profile is incomplete
  const needsOnboarding = Boolean(
    user && (!profile?.full_name || !profile?.major || !profile?.skill_tags || profile.skill_tags.length === 0)
  );`;

  const replNeedsOnboarding = `  // Determine if profile is incomplete (suppressed during loading to eliminate flicker)
  const needsOnboarding = Boolean(
    !isLoading &&
    !isLoadingProfile &&
    user &&
    profile &&
    (!profile.full_name || !profile.university_id || !profile.skill_tags || profile.skill_tags.length === 0)
  );`;

  if (res.includes(targetNeedsOnboarding)) {
    res = res.replace(targetNeedsOnboarding, replNeedsOnboarding);
  }

  // Pass isLoadingProfile in context value
  const targetContextValue = `      value={{
        user,
        profile,
        isLoading,
        isConfigured: configured,
        needsOnboarding,`;

  const replContextValue = `      value={{
        user,
        profile,
        isLoading,
        isLoadingProfile,
        isConfigured: configured,
        needsOnboarding,`;

  if (res.includes(targetContextValue)) {
    res = res.replace(targetContextValue, replContextValue);
  }

  return res;
});

// ====================================================
// 4. src/app/login/page.tsx
// Fix OTP routing to / or /dashboard for completed profile
// ====================================================
updateFile('src/app/login/page.tsx', (code) => {
  let res = code;

  const targetHandleVerify = `    try {
      const res = await verifyOtp(email.trim(), otpToken.trim());
      if (!res.success) {
        setError(res.error || 'Invalid or expired OTP code. Please check your code or retry.');
        setIsLoading(false);
        return;
      }
      router.push('/onboarding');
    } catch (err: any) {`;

  const replHandleVerify = `    try {
      const res = await verifyOtp(email.trim(), otpToken.trim());
      if (!res.success) {
        setError(res.error || 'Invalid or expired OTP code. Please check your code or retry.');
        setIsLoading(false);
        return;
      }
      // Bug #8: Route completed profiles to /dashboard, incomplete profiles to /onboarding
      const p = res.profile;
      const isComplete = Boolean(
        p &&
        (p.full_name || (p as any).username) &&
        p.university_id &&
        p.skill_tags &&
        p.skill_tags.length > 0
      );
      if (isComplete) {
        router.push('/dashboard');
      } else {
        router.push('/onboarding');
      }
    } catch (err: any) {`;

  if (res.includes(targetHandleVerify)) {
    res = res.replace(targetHandleVerify, replHandleVerify);
  }

  return res;
});

// ====================================================
// 5. src/app/talent/page.tsx
// Fix My Campus filter, include viewer's profile with 'You' badge,
// and compute header counts directly from active filtered query
// ====================================================
updateFile('src/app/talent/page.tsx', (code) => {
  let res = code;

  // Add allTalents useMemo to ensure viewer's completed profile is included
  const targetUserUniv = `  const userUnivId = profile?.university_id || 'univ-ui';

  const filteredTalents = useMemo(() => {
    return talents.filter((t) => {
      // Exclude self from workmate list
      if (user && t.id === user.id) return false;

      // University Scope Filter
      if (selectedUniv === 'my-campus') {
        if (t.university_id && t.university_id !== userUnivId) return false;
      } else if (selectedUniv !== 'all') {
        if (t.university_id !== selectedUniv) return false;
      }`;

  const replUserUniv = `  const currentUserUnivId = profile?.university_id;

  // Ensure the viewer's own completed profile is included in the directory
  const allTalents = useMemo(() => {
    if (profile && profile.skill_tags && profile.skill_tags.length > 0) {
      const exists = talents.some((t) => t.id === profile.id);
      if (!exists) {
        return [profile, ...talents];
      }
    }
    return talents;
  }, [talents, profile]);

  const filteredTalents = useMemo(() => {
    return allTalents.filter((t) => {
      // University Scope Filter (match viewer's university when scoped)
      if (selectedUniv === 'my-campus') {
        if (currentUserUnivId && t.university_id !== currentUserUnivId) {
          return false;
        }
      } else if (selectedUniv !== 'all') {
        if (t.university_id !== selectedUniv) return false;
      }`;

  if (res.includes(targetUserUniv)) {
    res = res.replace(targetUserUniv, replUserUniv);
  }

  // Update dependencies of filteredTalents
  const targetDeps = `  }, [talents, user, userUnivId, selectedUniv, onlyAvailable, selectedSkill, searchQuery]);`;
  const replDeps = `  }, [allTalents, currentUserUnivId, selectedUniv, onlyAvailable, selectedSkill, searchQuery]);`;
  if (res.includes(targetDeps)) {
    res = res.replace(targetDeps, replDeps);
  }

  // Update header counters to compute directly from filtered query and show skeleton while loading
  const targetHeaderCounters = `              <div className="flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-[#0f172a] border border-[#1e2d4a] shadow-xs text-xs text-slate-300">
                <div>
                  <span className="font-black text-white block text-base leading-none">
                    {talents.length}
                  </span>
                  <span className="text-slate-400">Registered Students</span>
                </div>
                <div className="h-6 w-px bg-[#1e2d4a]" />
                <div>
                  <span className="font-black text-emerald-400 block text-base leading-none">
                    {talents.filter((t) => t.is_available_for_workmates !== false).length}
                  </span>
                  <span className="text-slate-400">Available for Teams</span>
                </div>
              </div>`;

  const replHeaderCounters = `              <div className="flex items-center gap-4 px-4 py-2.5 rounded-2xl bg-[#0f172a] border border-[#1e2d4a] shadow-xs text-xs text-slate-300">
                <div>
                  <span className="font-black text-white block text-base leading-none">
                    {isLoading ? (
                      <span className="inline-block h-5 w-10 animate-pulse rounded bg-white/10" />
                    ) : (
                      filteredTalents.length
                    )}
                  </span>
                  <span className="text-slate-400">
                    {selectedUniv === 'my-campus' ? 'Campus Teammates' : 'Matching Students'}
                  </span>
                </div>
                <div className="h-6 w-px bg-[#1e2d4a]" />
                <div>
                  <span className="font-black text-emerald-400 block text-base leading-none">
                    {isLoading ? (
                      <span className="inline-block h-5 w-10 animate-pulse rounded bg-white/10" />
                    ) : (
                      filteredTalents.filter((t) => t.is_available_for_workmates !== false).length
                    )}
                  </span>
                  <span className="text-slate-400">Available for Teams</span>
                </div>
              </div>`;

  if (res.includes(targetHeaderCounters)) {
    res = res.replace(targetHeaderCounters, replHeaderCounters);
  }

  // Update toggle button text to show actual campus name
  const targetToggleBtn = `                <button
                  type="button"
                  onClick={() => setSelectedUniv('my-campus')}
                  className={\`px-3 py-1 rounded-lg font-bold transition-all \${
                    selectedUniv === 'my-campus'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }\`}
                >
                  My Campus ({profile?.university?.short_name || 'UI'})
                </button>`;

  const replToggleBtn = `                <button
                  type="button"
                  onClick={() => setSelectedUniv('my-campus')}
                  className={\`px-3 py-1 rounded-lg font-bold transition-all \${
                    selectedUniv === 'my-campus'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }\`}
                >
                  My Campus ({profile?.university?.short_name || 'My Campus'})
                </button>`;

  if (res.includes(targetToggleBtn)) {
    res = res.replace(targetToggleBtn, replToggleBtn);
  }

  // In card loop: check isSelf, add 'You' badge, and render Your Profile button
  const targetCardTitle = `                        <div>
                          <h3 className="font-extrabold text-white text-base leading-tight">
                            {t.full_name}
                          </h3>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">`;

  const replCardTitle = `                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-extrabold text-white text-base leading-tight">
                              {t.full_name}
                            </h3>
                            {user && t.id === user.id && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">`;

  if (res.includes(targetCardTitle)) {
    res = res.replace(targetCardTitle, replCardTitle);
  }

  const targetInviteBtn = `                    <button
                      type="button"
                      onClick={() => handleOpenInvite(t)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all hover:scale-[1.04] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-sky-200" />
                      Invite to Team
                    </button>`;

  const replInviteBtn = `                    {user && t.id === user.id ? (
                      <Link
                        href="/profile"
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#16223e] hover:bg-[#1f3158] text-slate-200 border border-[#253966] text-xs font-bold transition-all"
                      >
                        Your Profile
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenInvite(t)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30 transition-all hover:scale-[1.04] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sf-accent cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-sky-200" />
                        Invite to Team
                      </button>
                    )}`;

  if (res.includes(targetInviteBtn)) {
    res = res.replace(targetInviteBtn, replInviteBtn);
  }

  return res;
});

// ====================================================
// 6. src/app/page.tsx
// Eliminate zero-count counter flickers with pulse skeletons
// ====================================================
updateFile('src/app/page.tsx', (code) => {
  let res = code;

  const targetCounters = `                <div className="mt-6 grid grid-cols-2 divide-x divide-blue-200/15 border-y border-blue-200/15 py-4">
                  <div className="pr-4">
                    <span className="block text-3xl font-extrabold tabular-nums text-white">{activePostCount}</span>
                    <span className="mt-1 block text-xs font-medium text-blue-100/70">Active projects</span>
                  </div>
                  <div className="pl-4">
                    <span className="block text-3xl font-extrabold tabular-nums text-sky-200">{totalOpenRoles}</span>
                    <span className="mt-1 block text-xs font-medium text-blue-100/70">Open roles</span>
                  </div>
                </div>`;

  const replCounters = `                <div className="mt-6 grid grid-cols-2 divide-x divide-blue-200/15 border-y border-blue-200/15 py-4">
                  <div className="pr-4">
                    <span className="block text-3xl font-extrabold tabular-nums text-white">
                      {isLoading ? (
                        <span className="inline-block h-8 w-14 animate-pulse rounded bg-white/10" />
                      ) : (
                        activePostCount
                      )}
                    </span>
                    <span className="mt-1 block text-xs font-medium text-blue-100/70">Active projects</span>
                  </div>
                  <div className="pl-4">
                    <span className="block text-3xl font-extrabold tabular-nums text-sky-200">
                      {isLoading ? (
                        <span className="inline-block h-8 w-14 animate-pulse rounded bg-white/10" />
                      ) : (
                        totalOpenRoles
                      )}
                    </span>
                    <span className="mt-1 block text-xs font-medium text-blue-100/70">Open roles</span>
                  </div>
                </div>`;

  if (res.includes(targetCounters)) {
    res = res.replace(targetCounters, replCounters);
  }

  return res;
});

// ====================================================
// 7. src/components/Navbar.tsx
// Render clean skeleton pill while auth state initializes
// ====================================================
updateFile('src/components/Navbar.tsx', (code) => {
  let res = code;

  // Import isLoading from useAuth
  const targetAuthHook = `  const { user, profile, isConfigured, signOut, switchDemoUser, needsOnboarding } = useAuth();`;
  const replAuthHook = `  const { user, profile, isLoading, isConfigured, signOut, switchDemoUser, needsOnboarding } = useAuth();`;
  if (res.includes(targetAuthHook)) {
    res = res.replace(targetAuthHook, replAuthHook);
  }

  // Gate onboarding banner to only show when not loading
  const targetBanner = `      {/* Onboarding Alert Banner */}
      {needsOnboarding && (`;
  const replBanner = `      {/* Onboarding Alert Banner */}
      {!isLoading && needsOnboarding && (`;
  if (res.includes(targetBanner)) {
    res = res.replace(targetBanner, replBanner);
  }

  // Render clean skeleton pill while auth state initializes
  const targetUserAuth = `            {/* User Profile or Auth Button */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-sf-border bg-sf-inset hover:border-slate-600 hover:bg-[#14203d] transition-all text-xs"
                >
                  <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-700/60 text-sf-accent-soft flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                    {profile?.full_name?.charAt(0) || 'U'}
                  </div>
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="font-semibold text-white leading-tight">
                      {profile?.full_name || 'My Profile'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {currentUniv?.short_name || 'Verified Student'}
                    </span>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="sf-button-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                Sign In / Register
              </Link>
            )}`;

  const replUserAuth = `            {/* User Profile or Auth Button */}
            {isLoading ? (
              <div className="h-8 w-28 animate-pulse rounded-xl bg-white/10" />
            ) : user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border border-sf-border bg-sf-inset hover:border-slate-600 hover:bg-[#14203d] transition-all text-xs"
                >
                  <div className="w-7 h-7 rounded-lg bg-sky-950 border border-sky-700/60 text-sf-accent-soft flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                    {profile?.full_name?.charAt(0) || 'U'}
                  </div>
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="font-semibold text-white leading-tight">
                      {profile?.full_name || 'My Profile'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {currentUniv?.short_name || 'Verified Student'}
                    </span>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="sf-button-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                Sign In / Register
              </Link>
            )}`;

  if (res.includes(targetUserAuth)) {
    res = res.replace(targetUserAuth, replUserAuth);
  }

  return res;
});

// ====================================================
// 8. src/app/projects/create/page.tsx
// Gate the Post Project form for logged-out visitors
// ====================================================
updateFile('src/app/projects/create/page.tsx', (code) => {
  let res = code;

  // Import isLoading from useAuth
  const targetHook = `  const { user, profile, needsOnboarding } = useAuth();`;
  const replHook = `  const { user, profile, isLoading, needsOnboarding } = useAuth();`;
  if (res.includes(targetHook)) {
    res = res.replace(targetHook, replHook);
  }

  // Insert authentication guard before form return
  const targetReturn = `  const categories: ProjectCategory[] = [
    'Hackathon Team',
    'Student Project',
    'Club/UKM',
    'Campus Event',
    'Campus Startup',
  ];

  return (`;

  const replReturn = `  const categories: ProjectCategory[] = [
    'Hackathon Team',
    'Student Project',
    'Club/UKM',
    'Campus Event',
    'Campus Startup',
  ];

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 max-w-3xl py-12 animate-pulse space-y-6 bg-[#0a0f1d] min-h-screen text-slate-100">
        <div className="h-6 w-32 bg-[#16223e] rounded" />
        <div className="h-10 w-2/3 bg-[#16223e] rounded" />
        <div className="h-64 bg-[#0f172a] rounded-3xl border border-[#1e2d4a] p-6" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 max-w-lg py-16 text-center space-y-5 bg-[#0a0f1d] min-h-screen text-slate-100">
        <div className="w-14 h-14 rounded-2xl bg-blue-950/60 text-sky-400 border border-blue-800/80 flex items-center justify-center mx-auto shadow-lg shadow-blue-950/50">
          <Briefcase className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Sign In to Post a Project</h2>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed mt-2">
            You must be logged in with a campus student account to post recruitment listings, invite teammates, and review applicant pitches.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/login?mode=signin"
            className="w-full sm:w-auto sf-button-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
          >
            Sign In with Campus Account
          </Link>
          <Link
            href="/login?mode=signup"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold bg-[#16223e] hover:bg-[#1c2c50] text-slate-200 border border-[#24375b] transition-colors"
          >
            Create New Account
          </Link>
        </div>
      </div>
    );
  }

  return (`;

  if (res.includes(targetReturn)) {
    res = res.replace(targetReturn, replReturn);
  }

  return res;
});
