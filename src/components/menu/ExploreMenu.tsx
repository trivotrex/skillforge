'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Compass,
  Globe,
  Search,
  X,
} from 'lucide-react';
import BranchedMenu, { type BranchedMenuItem } from '@/components/ui/BranchedMenu';
import { CampusStamp } from '@/components/ui/CampusStamp';
import { ProfileAvatar } from '@/components/profile/ProfileMedia';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useMotionPreference } from '@/components/motion/MotionProvider';
import { dataService } from '@/lib/supabaseClient';
import { isProjectPro } from '@/lib/subscription';
import { PRESEEDED_UNIVERSITIES } from '@/lib/universities';
import { glideToId } from '@/lib/motion';
import type { Profile, ProjectWithRoles } from '@/types/database';
import {
  EXPLORE_GROUPS,
  EXPLORE_GROUP_LABELS_ID,
  EXPLORE_MENU,
  type ExploreMenuItem,
} from './menuItems';
import { translateCategory, translateRoleFilter } from '@/lib/i18n';

const TALENT_TRACKS = ['Frontend', 'Backend', 'UI/UX', 'AI/Data', 'Product/Biz', 'Mobile'];

let compassCache: {
  projects: ProjectWithRoles[];
  talent: Profile[];
} | null = null;

function openRolesOf(project: ProjectWithRoles) {
  return project.roles.filter((role) => role.status === 'Open');
}

function universityFor(universityId?: string | null, embedded?: ProjectWithRoles['university']) {
  return embedded || PRESEEDED_UNIVERSITIES.find((item) => item.id === universityId) || null;
}

export function ExploreMenuButton({ variant = 'navbar' }: { variant?: 'navbar' | 'mobile' }) {
  const { user } = useAuth();
  const { language, isId, setLanguage } = useLanguage();
  const { reduced } = useMotionPreference();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const exploreDialogRef = useFocusTrap<HTMLDivElement>(open, () => setOpen(false));
  const [query, setQuery] = useState('');
  const [activeHref, setActiveHref] = useState('/opportunities');
  const [searchIndex, setSearchIndex] = useState(0);
  const [projects, setProjects] = useState<ProjectWithRoles[]>(compassCache?.projects ?? []);
  const [talent, setTalent] = useState<Profile[]>(compassCache?.talent ?? []);
  const [loadingData, setLoadingData] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const items = useMemo(
    () => EXPLORE_MENU.filter((item) => !item.signedInOnly || user),
    [user]
  );

  useEffect(() => {
    if (!items.some((item) => item.href === activeHref)) {
      setActiveHref(items[0]?.href ?? '/opportunities');
    }
  }, [activeHref, items]);

  // Global Cmd+K / Ctrl+K shortcut registered once on the desktop trigger.
  useEffect(() => {
    if (variant !== 'navbar') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variant]);

  // Load live campus data on first open and cache for instant reopening.
  useEffect(() => {
    if (!open) return;
    if (compassCache) {
      setProjects(compassCache.projects);
      setTalent(compassCache.talent);
      return;
    }
    let active = true;
    setLoadingData(true);
    Promise.all([
      dataService.getProjects().catch(() => [] as ProjectWithRoles[]),
      dataService.getTalentProfiles().catch(() => [] as Profile[]),
    ])
      .then(([loadedProjects, loadedTalent]) => {
        if (!active) return;
        compassCache = { projects: loadedProjects, talent: loadedTalent };
        setProjects(loadedProjects);
        setTalent(loadedTalent);
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const navigate = useCallback(
    (href: string) => {
      setOpen(false);
      setQuery('');
      if (href.startsWith('/#') && pathname === '/') {
        const id = href.slice(2);
        window.requestAnimationFrame(() => glideToId(id, { reduced, offset: 72 }));
        return;
      }
      router.push(href);
    },
    [pathname, reduced, router]
  );

  const openProjects = useMemo(() => {
    return projects
      .filter((project) => project.status === 'Open' && openRolesOf(project).length > 0)
      .sort((a, b) => {
        const proDiff = Number(isProjectPro(b)) - Number(isProjectPro(a));
        if (proDiff !== 0) return proDiff;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [projects]);

  const openRoleTotal = useMemo(
    () => openProjects.reduce((sum, project) => sum + openRolesOf(project).length, 0),
    [openProjects]
  );

  const crossCampusCount = useMemo(
    () => openProjects.filter((project) => project.is_cross_campus).length,
    [openProjects]
  );

  const campusCounts = useMemo(() => {
    const map = new Map<string, { id: string; shortName: string; name: string; count: number }>();
    for (const university of PRESEEDED_UNIVERSITIES) {
      map.set(university.id, {
        id: university.id,
        shortName: university.short_name,
        name: university.name,
        count: 0,
      });
    }
    for (const project of openProjects) {
      const university = universityFor(project.university_id, project.university);
      if (!university) continue;
      const entry = map.get(university.id) ?? {
        id: university.id,
        shortName: university.short_name,
        name: university.name,
        count: 0,
      };
      entry.count += openRolesOf(project).length;
      map.set(university.id, entry);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.shortName.localeCompare(b.shortName)
    );
  }, [openProjects]);

  const activeCampuses = useMemo(
    () => campusCounts.filter((campus) => campus.count > 0),
    [campusCounts]
  );

  const featuredRoles = useMemo(() => {
    return openProjects
      .flatMap((project) =>
        openRolesOf(project).map((role) => ({
          project,
          role,
          campus: universityFor(project.university_id, project.university),
        }))
      )
      .slice(0, 3);
  }, [openProjects]);

  const availableTalent = useMemo(
    () => talent.filter((item) => item.is_available_for_workmates !== false),
    [talent]
  );

  const menuSections = useMemo<BranchedMenuItem[]>(() => {
    return EXPLORE_GROUPS.map((group) => {
      const groupItems = items.filter((item) => item.group === group);
      return {
        label: isId ? EXPLORE_GROUP_LABELS_ID[group] : group,
        children: groupItems.map((item) => ({
          value: item.href,
          label: isId ? item.labelId : item.label,
          icon: item.icon,
        })),
      };
    }).filter((section) => (section.children?.length ?? 0) > 0);
  }, [isId, items]);

  const trimmedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) {
      return {
        destinations: [] as ExploreMenuItem[],
        campuses: [] as typeof campusCounts,
        projects: [] as ProjectWithRoles[],
        flatHrefs: [] as string[],
      };
    }

    const destinations = items.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmedQuery) ||
        item.labelId.toLowerCase().includes(trimmedQuery) ||
        item.description.toLowerCase().includes(trimmedQuery) ||
        item.descriptionId.toLowerCase().includes(trimmedQuery)
    );
    const campuses = campusCounts
      .filter(
        (campus) =>
          campus.shortName.toLowerCase().includes(trimmedQuery) ||
          campus.name.toLowerCase().includes(trimmedQuery)
      )
      .slice(0, 5);
    const matchedProjects = openProjects
      .filter(
        (project) =>
          project.title.toLowerCase().includes(trimmedQuery) ||
          project.category.toLowerCase().includes(trimmedQuery) ||
          openRolesOf(project).some(
            (role) =>
              role.role_title.toLowerCase().includes(trimmedQuery) ||
              role.required_skills.some((skill) => skill.toLowerCase().includes(trimmedQuery))
          )
      )
      .slice(0, 5);

    const flatHrefs = [
      ...destinations.map((item) => item.href),
      ...campuses.map((campus) => `/opportunities?campus=${encodeURIComponent(campus.id)}`),
      ...matchedProjects.map((project) => `/projects/${project.id}`),
    ];

    return { destinations, campuses, projects: matchedProjects, flatHrefs };
  }, [campusCounts, items, openProjects, trimmedQuery]);

  useEffect(() => {
    setSearchIndex(0);
  }, [trimmedQuery]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 10);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (trimmedQuery) {
        const total = searchResults.flatHrefs.length;
        if (total === 0) return;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setSearchIndex((current) => (current + 1) % total);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          setSearchIndex((current) => (current - 1 + total) % total);
        } else if (event.key === 'Enter' && document.activeElement === searchInputRef.current) {
          const target = searchResults.flatHrefs[searchIndex];
          if (target) {
            event.preventDefault();
            navigate(target);
          }
        }
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const currentIdx = items.findIndex((item) => item.href === activeHref);
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const nextIdx =
          currentIdx < 0 ? 0 : (currentIdx + delta + items.length) % items.length;
        const nextItem = items[nextIdx];
        if (nextItem) setActiveHref(nextItem.href);
      } else if (event.key === 'Enter' && document.activeElement === searchInputRef.current) {
        if (activeHref) {
          event.preventDefault();
          navigate(activeHref);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeHref, items, navigate, open, searchIndex, searchResults.flatHrefs, trimmedQuery]);

  const activeDestination = items.find((item) => item.href === activeHref) ?? items[0];

  const renderPreviewDesk = () => {
    if (!activeDestination) return null;

    if (activeDestination.href === '/opportunities') {
      return (
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Papan peluang' : 'Opportunities board'}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {isId
                    ? `${openProjects.length} proyek aktif · ${openRoleTotal} peran terbuka di ${activeCampuses.length} kampus`
                    : `${openProjects.length} active projects · ${openRoleTotal} open roles across ${activeCampuses.length} campuses`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/opportunities')}
                className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
              >
                {isId ? 'Buka papan' : 'Open board'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {activeCampuses.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                  {isId ? 'Langsung ke kampus' : 'Jump directly to a campus'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeCampuses.slice(0, 8).map((campus) => (
                    <button
                      key={campus.id}
                      type="button"
                      onClick={() =>
                        navigate(`/opportunities?campus=${encodeURIComponent(campus.id)}`)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      <CampusStamp code={campus.shortName} />
                      <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                        {campus.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                {isId ? 'Sedang merekrut saat ini' : 'Hiring right now'}
              </p>
              {loadingData && openProjects.length === 0 ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-12 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]"
                    />
                  ))}
                </div>
              ) : openProjects.length === 0 ? (
                <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-xs text-[var(--text-muted)]">
                  {isId
                    ? 'Belum ada peran terbuka yang dimuat. Buka papan lengkap untuk menyegarkan.'
                    : 'No open roles loaded yet. Open the full board to refresh.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {openProjects.slice(0, 3).map((project) => {
                    const campus = universityFor(project.university_id, project.university);
                    const rolesCount = openRolesOf(project).length;
                    return (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => navigate(`/projects/${project.id}`)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {project.title}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <CampusStamp code={campus?.short_name} />
                            <span>{translateCategory(project.category, language)}</span>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                          {rolesCount} {isId ? 'peran' : rolesCount === 1 ? 'role' : 'roles'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (activeDestination.href === '/talent') {
      return (
        <div className="flex h-full flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {isId ? 'Direktori talenta' : 'Talent directory'}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {isId
                    ? `${availableTalent.length} mahasiswa terverifikasi siap bergabung ke tim kampus`
                    : `${availableTalent.length} verified students available for campus teams`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/talent')}
                className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
              >
                {isId ? 'Buka direktori' : 'Open directory'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                {isId ? 'Jelajahi per jalur' : 'Browse by track'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {TALENT_TRACKS.map((track) => (
                  <button
                    key={track}
                    type="button"
                    onClick={() => navigate(`/talent?role=${encodeURIComponent(track)}`)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {translateRoleFilter(track, language)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                {isId ? 'Builder tersedia' : 'Available builders'}
              </p>
              <div className="space-y-2">
                {availableTalent.slice(0, 3).map((person) => {
                  const campus = universityFor(person.university_id, person.university);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => navigate(`/profile/${encodeURIComponent(person.id)}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <ProfileAvatar
                          url={person.avatar_url}
                          name={person.full_name}
                          size={32}
                          className="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {person.full_name}
                          </p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {person.major || (isId ? 'Mahasiswa S1' : 'Undergraduate')}
                          </p>
                        </div>
                      </div>
                      <CampusStamp code={campus?.short_name} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (activeDestination.href === '/#featured-roles') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {isId ? 'Peran unggulan minggu ini' : 'Featured roles this week'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isId
                  ? 'Posisi terbuka diurutkan berdasarkan prioritas Pro dan terbaru'
                  : 'Open positions sorted by Pro priority and freshness'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/#featured-roles')}
              className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
            >
              {isId ? 'Ke bagian ini' : 'Jump to section'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2.5">
            {featuredRoles.map(({ project, role, campus }) => (
              <button
                key={role.id}
                type="button"
                onClick={() => navigate(`/projects/${project.id}`)}
                className="block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {role.role_title}
                  </span>
                  <CampusStamp code={campus?.short_name} />
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                  {project.title}
                </p>
                {role.required_skills.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {role.required_skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs text-[var(--text-muted)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (activeDestination.href === '/#how-it-works') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {isId ? 'Cara kerja pencocokan kampus' : 'How campus matching works'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isId
                  ? 'Dari verifikasi kampus hingga obrolan shortlist privat'
                  : 'From campus verification to private shortlist chat'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/#how-it-works')}
              className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
            >
              {isId ? 'Ke bagian ini' : 'Jump to section'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <ol className="space-y-2.5">
            {(isId
              ? [
                  {
                    num: '01',
                    title: 'Verifikasi email kampusmu',
                    body: 'Masuk dengan alamat .ac.id atau .edu resmi agar setiap anggota terhubung ke mahasiswa asli.',
                  },
                  {
                    num: '02',
                    title: 'Lengkapi profil skill kamu',
                    body: 'Tambahkan jurusan, angkatan, dan keahlian untuk melihat skor kecocokan jujur di setiap peran terbuka.',
                  },
                  {
                    num: '03',
                    title: 'Ajukan diri dan buka obrolan tim',
                    body: 'Kirim ringkasan singkat. WhatsApp dan utas pesan hanya terbuka setelah kamu terpilih atau diterima.',
                  },
                ]
              : [
                  {
                    num: '01',
                    title: 'Verify your campus email',
                    body: 'Sign in with a recognised .ac.id or .edu address so every member maps to a real student.',
                  },
                  {
                    num: '02',
                    title: 'Build your skill profile',
                    body: 'Add your major, cohort, and skills to see honest overlap scores on every open role.',
                  },
                  {
                    num: '03',
                    title: 'Pitch and unlock squad chat',
                    body: 'Send a short pitch. WhatsApp and in-app threads unlock only when shortlisted or accepted.',
                  },
                ]
            ).map((step) => (
              <li
                key={step.title}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">{step.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      );
    }

    if (activeDestination.href === '/projects/create') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {isId ? 'Buat proyek' : 'Post a project'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isId
                  ? 'Buka rekrutmen terverifikasi untuk kampusmu atau lintas universitas'
                  : 'Open a verified recruitment listing for your campus or across universities'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/projects/create')}
              className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
            >
              {isId ? 'Mulai posting' : 'Start posting'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="space-y-2.5">
            {(isId
              ? [
                  { num: '01', label: 'Ringkasan proyek & cakupan kampus', detail: 'Pilih Hackathon, UKM, Startup, Acara, atau Proyek Mahasiswa.' },
                  { num: '02', label: 'Peran terbuka & skill yang dibutuhkan', detail: 'Cantumkan peran agar mahasiswa melihat kecocokan skill sebelum melamar.' },
                  { num: '03', label: 'Shortlist di Dasbor', detail: 'Tinjau lamaran masuk dan buka obrolan tim secara langsung.' },
                ]
              : [
                  { num: '01', label: 'Project summary & campus scope', detail: 'Choose Hackathon, UKM, Startup, Event, or Student Project.' },
                  { num: '02', label: 'Open roles & required skills', detail: 'List roles so students see skill compatibility before pitching.' },
                  { num: '03', label: 'Shortlist in Dashboard', detail: 'Review incoming pitches and unlock direct squad chat.' },
                ]
            ).map((row) => (
              <div
                key={row.label}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">{row.label}</p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{row.detail}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeDestination.href === '/pricing') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {isId ? 'Harga mahasiswa yang sederhana' : 'Simple student pricing'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isId
                  ? 'Keanggotaan 30 hari sudah termasuk PPN tanpa biaya tersembunyi'
                  : '30-day memberships with VAT included and zero hidden fees'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
            >
              {isId ? 'Bandingkan paket' : 'Compare plans'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
            {(isId
              ? [
                  { name: 'Gratis', price: 'Rp 0', note: 'Jelajahi semua kampus, 2 lamaran aktif, 1 proyek' },
                  { name: 'Plus', price: 'Rp 15.000/bln', note: 'Lamaran tak terbatas, rincian celah skill, undangan langsung' },
                  { name: 'Pro', price: 'Rp 25.000/bln', note: 'Proyek tak terbatas, penempatan prioritas, sorotan Builder Pro' },
                ]
              : [
                  { name: 'Free', price: 'Rp 0', note: 'Browse all campuses, 2 active applications, 1 project' },
                  { name: 'Plus', price: 'Rp 15.000/mo', note: 'Unlimited applications, skill-gap breakdown, direct invites' },
                  { name: 'Pro', price: 'Rp 25.000/mo', note: 'Unlimited projects, priority placement, Pro Builder boost' },
                ]
            ).map((plan) => (
              <div key={plan.name} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{plan.name}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{plan.note}</p>
                </div>
                <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-[var(--text-primary)]">
                  {plan.price}
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeDestination.href === '/about') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {isId ? 'Tentang SkillForge' : 'About SkillForge'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isId
                  ? 'Rekrutmen terverifikasi dan pencocokan skill untuk tim mahasiswa Indonesia'
                  : 'Verified recruitment and skill-matching built for Indonesian university teams'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
            >
              {isId ? 'Baca selengkapnya' : 'Read story'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { label: isId ? 'Kampus' : 'Campuses', value: PRESEEDED_UNIVERSITIES.length },
              { label: isId ? 'Peran terbuka' : 'Open roles', value: openRoleTotal },
              { label: isId ? 'Lintas kampus' : 'Cross-campus', value: crossCampusCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5"
              >
                <p className="text-xl font-medium tabular-nums text-[var(--text-primary)]">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activeDestination.href === '/help') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {isId ? 'Bantuan & FAQ' : 'Help & FAQ'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {isId
                  ? 'Jawaban seputar verifikasi kampus, pencocokan skill, dan privasi'
                  : 'Answers on campus verification, skill matching, and privacy'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/help')}
              className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
            >
              {isId ? 'Buka FAQ' : 'Open FAQ'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="space-y-2">
            {(isId
              ? [
                  'Mengapa email .ac.id atau .edu wajib untuk bergabung?',
                  'Bagaimana skor kecocokan skill dihitung?',
                  'Siapa yang dapat melihat nomor WhatsApp atau kontak pribadi saya?',
                ]
              : [
                  'Why is a .ac.id or .edu email required to join?',
                  'How is the skill compatibility score calculated?',
                  'Who can see my WhatsApp number or personal contact?',
                ]
            ).map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => navigate('/help')}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-left text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
              >
                <span className="truncate">{question}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      );
    }

    const activeLabel = isId ? activeDestination.labelId : activeDestination.label;
    const activeDesc = isId ? activeDestination.descriptionId : activeDestination.description;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {activeLabel}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {activeDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(activeDestination.href)}
            className="sf-btn-primary h-8 rounded-lg px-3 text-xs"
          >
            {isId ? 'Buka halaman' : 'Open page'}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          {isId
            ? `Tekan Enter atau klik Buka halaman untuk langsung membuka ${activeLabel}.`
            : `Press Enter or click Open page to jump straight to ${activeLabel}.`}
        </div>
      </div>
    );
  };

  const campusResultOffset = searchResults.destinations.length;
  const projectResultOffset = campusResultOffset + searchResults.campuses.length;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          variant === 'navbar'
            ? isId
              ? 'Jelajahi SkillForge (Ctrl+K)'
              : 'Explore SkillForge (Ctrl+K)'
            : isId
              ? 'Jelajahi SkillForge'
              : 'Explore SkillForge'
        }
        title={
          variant === 'navbar'
            ? isId
              ? 'Jelajahi SkillForge (Ctrl+K)'
              : 'Explore SkillForge (Ctrl+K)'
            : isId
              ? 'Jelajahi SkillForge'
              : 'Explore SkillForge'
        }
        className={
          variant === 'mobile'
            ? 'flex flex-col items-center gap-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]'
            : 'group inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-150 hover:-translate-y-[0.5px] hover:border-[var(--sf-action)]/55 hover:bg-[var(--bg-elevated)] hover:text-[var(--sf-action)] hover:shadow-[0_3px_10px_rgba(0,0,0,0.12)] active:translate-y-[0.5px] active:scale-95 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-action)]'
        }
      >
        <Compass
          className={
            variant === 'mobile'
              ? 'h-4 w-4'
              : 'h-[18px] w-[18px] transition-transform duration-150 group-hover:rotate-12'
          }
          aria-hidden="true"
        />
        {variant === 'mobile' && <span>{isId ? 'Jelajahi' : 'Explore'}</span>}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={exploreDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={isId ? 'Jelajahi SkillForge' : 'Explore SkillForge'}
            data-lenis-prevent
            className={`fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto overscroll-contain bg-[var(--bg-canvas)]/80 p-4 backdrop-blur-sm sm:p-6 ${
              reduced ? '' : 'animate-fadeIn'
            }`}
            onClick={(event) => {
              if (!(event.target as HTMLElement).closest('[data-explore-panel]')) {
                setOpen(false);
              }
            }}
          >
            <div
              data-explore-panel
              className={`my-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[0_16px_48px_rgba(0,0,0,0.14)] ${
                reduced ? '' : 'animate-scaleUp'
              }`}
              onClick={(event) => event.stopPropagation()}
            >
              {/* Search header */}
              <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
                <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={isId ? 'Cari halaman, kampus, atau peran terbuka' : 'Search pages, campuses, or open roles'}
                  aria-label={isId ? 'Cari halaman, kampus, atau peran terbuka' : 'Search pages, campuses, or open roles'}
                  className="sf-input-plain h-8 flex-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label={isId ? 'Hapus pencarian' : 'Clear search'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <div
                  role="group"
                  aria-label={isId ? 'Bahasa' : 'Language'}
                  className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-xs font-semibold"
                >
                  <Globe className="ml-1 h-3 w-3 text-[var(--text-muted)]" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`rounded-md px-1.5 py-0.5 transition-colors ${
                      language === 'en'
                        ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('id')}
                    className={`rounded-md px-1.5 py-0.5 transition-colors ${
                      language === 'id'
                        ? 'bg-[var(--sf-action-bg)] text-[var(--sf-foreground)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    ID
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={isId ? 'Tutup menu jelajahi' : 'Close explore menu'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Body */}
              {trimmedQuery ? (
                <div className="max-h-[420px] overflow-y-auto p-4 sm:p-5 space-y-5">
                  {searchResults.flatHrefs.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {isId
                          ? 'Tidak ada halaman, kampus, atau peran yang cocok'
                          : 'No matching pages, campuses, or roles'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="sf-btn-secondary mt-4 h-8 text-xs"
                      >
                        {isId ? 'Hapus pencarian' : 'Clear search'}
                      </button>
                    </div>
                  ) : (
                    <>
                      {searchResults.destinations.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                            {isId ? 'Halaman' : 'Pages'}
                          </p>
                          <div className="space-y-1">
                            {searchResults.destinations.map((item, idx) => {
                              const Icon = item.icon;
                              const isHighlighted = idx === searchIndex;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onMouseEnter={() => setSearchIndex(idx)}
                                  onClick={() => navigate(item.href)}
                                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                                    isHighlighted
                                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-inset)]'
                                  }`}
                                >
                                  <span className="flex min-w-0 items-center gap-3">
                                    <Icon className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                                    <span className="min-w-0">
                                      <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                                        {isId ? item.labelId : item.label}
                                      </span>
                                      <span className="block truncate text-xs text-[var(--text-muted)]">
                                        {isId ? item.descriptionId : item.description}
                                      </span>
                                    </span>
                                  </span>
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {searchResults.campuses.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                            {isId ? 'Kampus' : 'Campuses'}
                          </p>
                          <div className="space-y-1">
                            {searchResults.campuses.map((campus, campusIdx) => {
                              const idx = campusResultOffset + campusIdx;
                              const isHighlighted = idx === searchIndex;
                              return (
                                <button
                                  key={campus.id}
                                  type="button"
                                  onMouseEnter={() => setSearchIndex(idx)}
                                  onClick={() =>
                                    navigate(`/opportunities?campus=${encodeURIComponent(campus.id)}`)
                                  }
                                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                                    isHighlighted
                                      ? 'bg-[var(--bg-elevated)]'
                                      : 'hover:bg-[var(--bg-inset)]'
                                  }`}
                                >
                                  <span className="flex min-w-0 items-center gap-3">
                                    <CampusStamp code={campus.shortName} />
                                    <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                                      {campus.name}
                                    </span>
                                  </span>
                                  <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                                    {campus.count} {isId ? 'peran' : campus.count === 1 ? 'role' : 'roles'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {searchResults.projects.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
                            {isId ? 'Proyek terbuka' : 'Open projects'}
                          </p>
                          <div className="space-y-1">
                            {searchResults.projects.map((project, projectIdx) => {
                              const idx = projectResultOffset + projectIdx;
                              const isHighlighted = idx === searchIndex;
                              const campus = universityFor(project.university_id, project.university);
                              const count = openRolesOf(project).length;
                              return (
                                <button
                                  key={project.id}
                                  type="button"
                                  onMouseEnter={() => setSearchIndex(idx)}
                                  onClick={() => navigate(`/projects/${project.id}`)}
                                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                                    isHighlighted
                                      ? 'bg-[var(--bg-elevated)]'
                                      : 'hover:bg-[var(--bg-inset)]'
                                  }`}
                                >
                                  <span className="flex min-w-0 items-center gap-3">
                                    <CampusStamp code={campus?.short_name} />
                                    <span className="min-w-0">
                                      <span className="block truncate text-xs font-semibold text-[var(--text-primary)]">
                                        {project.title}
                                      </span>
                                      <span className="block truncate text-xs text-[var(--text-muted)]">
                                        {openRolesOf(project).map((r) => r.role_title).join(' · ')}
                                      </span>
                                    </span>
                                  </span>
                                  <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                                    {count} {isId ? 'terbuka' : 'open'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-col md:flex-row">
                  <div className="w-full shrink-0 border-b border-[var(--border-subtle)] p-4 md:w-[272px] md:border-b-0 md:border-r">
                    <BranchedMenu
                      items={menuSections}
                      defaultOpen={[0, 1, 2]}
                      activeValue={activeHref}
                      width={240}
                      rowHeight={36}
                      indent={38}
                      fontSize={13}
                      color="var(--text-primary)"
                      accentColor="var(--sf-action)"
                      lineColor="var(--border-strong)"
                      onHover={(value, item) => setActiveHref(item.value ?? value)}
                      onSelect={(value, item) => navigate(item.value ?? value)}
                    />
                  </div>

                  <div className="min-h-[360px] flex-1 p-5 sm:p-6">
                    <div key={activeDestination?.href} className="sf-tab-enter h-full">
                      {renderPreviewDesk()}
                    </div>
                  </div>
                </div>
              )}

              {/* Keyboard hint bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] px-5 py-2.5 text-xs text-[var(--text-muted)]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs">
                      ↑
                    </kbd>
                    <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs">
                      ↓
                    </kbd>
                    <span>{isId ? 'navigasi' : 'navigate'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs">
                      ↵
                    </kbd>
                    <span>{isId ? 'buka' : 'open'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-xs">
                      Esc
                    </kbd>
                    <span>{isId ? 'tutup' : 'close'}</span>
                  </span>
                </div>
                <span className="font-mono text-xs">{isId ? 'Kompas Kampus' : 'Campus Compass'}</span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
