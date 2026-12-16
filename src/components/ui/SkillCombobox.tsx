'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { ALL_SKILLS, SKILL_TRACKS } from '@/lib/taxonomy';
import { MobileSheet } from '@/components/ui/MobileSheet';
import { useLanguage } from '@/context/LanguageContext';
import { translateSkillTrack } from '@/lib/i18n';

export interface SkillComboboxProps {
  value: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
  compact?: boolean;
  maxChipsPreview?: number;
  className?: string;
  ariaLabel?: string;
}

interface DropdownCoords {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  placedAbove: boolean;
}

type SkillNavItem =
  | { kind: 'skill'; skill: string; track: string }
  | { kind: 'custom-add'; skill: string };

const TRACK_ENTRIES = Object.entries(SKILL_TRACKS);
const KNOWN_SKILLS_LOWER = new Set(ALL_SKILLS.map((skill) => skill.toLowerCase()));

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  return isMobile;
}

function renderHighlightedSkill(text: string, query: string): React.ReactNode {
  if (!query) return text;
  const lowerText = text.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const matchIdx = lowerText.indexOf(lowerQuery);
  if (matchIdx === -1) return text;

  const before = text.slice(0, matchIdx);
  const match = text.slice(matchIdx, matchIdx + query.length);
  const after = text.slice(matchIdx + query.length);

  return (
    <>
      {before}
      <mark className="rounded-xs bg-[var(--sf-action-bg)]/20 px-0.5 font-semibold text-[var(--text-primary)]">
        {match}
      </mark>
      {after}
    </>
  );
}

/**
 * Searchable multi-select skill combobox backed by SKILL_TRACKS with
 * track grouping, case-insensitive deduplication, match highlighting, custom skill entry,
 * and a dedicated sticky bottom-sheet picker on mobile viewports.
 */
export function SkillCombobox({
  value,
  onChange,
  placeholder,
  compact = false,
  maxChipsPreview,
  className = '',
  ariaLabel,
}: SkillComboboxProps) {
  const { language, isId } = useLanguage();
  const resolvedPlaceholder = placeholder ?? (isId ? 'Cari atau tambah skill...' : 'Search or add skills...');
  const resolvedAriaLabel = ariaLabel ?? (isId ? 'Pilih skill' : 'Select skills');
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const isMobile = useIsMobileViewport();
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [mobileTrack, setMobileTrack] = useState<string>('All');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState<DropdownCoords | null>(null);

  const selectedLowerMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const skill of value) {
      const trimmed = skill.trim();
      if (trimmed && !map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    }
    return map;
  }, [value]);

  const trimmedQuery = query.trim();
  const lowerQuery = trimmedQuery.toLowerCase();

  const filteredTracks = useMemo(() => {
    if (!lowerQuery) {
      return TRACK_ENTRIES.map(([track, skills]) => ({
        track,
        skills: [...skills],
      }));
    }
    return TRACK_ENTRIES.map(([track, skills]) => ({
      track,
      skills: skills.filter(
        (skill) =>
          skill.toLowerCase().includes(lowerQuery) ||
          track.toLowerCase().includes(lowerQuery)
      ),
    })).filter((group) => group.skills.length > 0);
  }, [lowerQuery]);

  const mobileTracks = useMemo(() => {
    if (lowerQuery || mobileTrack === 'All') {
      return filteredTracks;
    }
    return filteredTracks.filter((group) => group.track === mobileTrack);
  }, [filteredTracks, lowerQuery, mobileTrack]);

  const showCustomAdd = useMemo(() => {
    if (!trimmedQuery) return false;
    return !KNOWN_SKILLS_LOWER.has(lowerQuery) && !selectedLowerMap.has(lowerQuery);
  }, [lowerQuery, selectedLowerMap, trimmedQuery]);

  const { indexedTracks, customAddIndex, navItems } = useMemo(() => {
    const items: SkillNavItem[] = [];
    const tracksWithIndex = filteredTracks.map((group) => ({
      track: group.track,
      skills: group.skills.map((skill) => {
        const index = items.length;
        items.push({ kind: 'skill', skill, track: group.track });
        return { skill, index };
      }),
    }));
    let addIdx = -1;
    if (showCustomAdd) {
      addIdx = items.length;
      items.push({ kind: 'custom-add', skill: trimmedQuery });
    }
    return {
      indexedTracks: tracksWithIndex,
      customAddIndex: addIdx,
      navItems: items,
    };
  }, [filteredTracks, showCustomAdd, trimmedQuery]);

  const visibleChips = useMemo(() => {
    if (maxChipsPreview !== undefined && maxChipsPreview >= 0 && value.length > maxChipsPreview) {
      return value.slice(0, maxChipsPreview);
    }
    return value;
  }, [maxChipsPreview, value]);

  const hiddenChipCount = Math.max(0, value.length - visibleChips.length);

  const computeCoords = useCallback((): DropdownCoords | null => {
    const container = containerRef.current;
    if (!container || typeof window === 'undefined') return null;
    const rect = container.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const desiredWidth = Math.min(Math.max(rect.width, 288), viewportW - 16);
    const left = Math.max(8, Math.min(rect.left, viewportW - desiredWidth - 8));

    const spaceBelow = viewportH - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    const measuredHeight = menuRef.current?.offsetHeight ?? 320;
    const placedAbove = spaceBelow < Math.min(measuredHeight, 260) && spaceAbove > spaceBelow;

    if (placedAbove) {
      return {
        left,
        width: desiredWidth,
        bottom: viewportH - rect.top + 6,
        placedAbove: true,
      };
    }
    return {
      left,
      width: desiredWidth,
      top: rect.bottom + 6,
      placedAbove: false,
    };
  }, []);

  const updatePosition = useCallback(() => {
    if (isMobile) return;
    const next = computeCoords();
    if (next) setCoords(next);
  }, [computeCoords, isMobile]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setIsVisible(false);
    setQuery('');
    setMobileTrack('All');
    setActiveIndex(-1);
  }, []);

  const openMenu = useCallback(() => {
    if (!isMobile) {
      const initialCoords = computeCoords();
      if (initialCoords) setCoords(initialCoords);
      setActiveIndex((prev) => (prev >= 0 ? prev : 0));
    }
    setIsOpen(true);
  }, [computeCoords, isMobile]);

  useLayoutEffect(() => {
    if (!isOpen || isMobile) return;
    updatePosition();
    const raf = requestAnimationFrame(() => {
      updatePosition();
      setIsVisible(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [isMobile, isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen || isMobile) return;
    updatePosition();
  }, [isMobile, isOpen, navItems.length, value.length, updatePosition]);

  useEffect(() => {
    if (!isOpen || isMobile) return;

    const handleScrollOrResize = () => updatePosition();
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (containerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      closeMenu();
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [closeMenu, isMobile, isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen || isMobile) return;
    if (navItems.length === 0) {
      setActiveIndex(-1);
    } else if (activeIndex < 0 || activeIndex >= navItems.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, isMobile, isOpen, navItems.length]);

  useEffect(() => {
    if (!isOpen || isMobile || activeIndex < 0) return;
    const list = listRef.current;
    if (!list) return;
    const activeEl = list.querySelector<HTMLElement>(
      `[data-nav-index="${activeIndex}"]`
    );
    if (!activeEl) return;

    const elTop = activeEl.offsetTop;
    const elBottom = elTop + activeEl.offsetHeight;
    if (elTop < list.scrollTop) {
      list.scrollTop = elTop;
    } else if (elBottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = elBottom - list.clientHeight;
    }
  }, [activeIndex, isMobile, isOpen]);

  const toggleSkill = useCallback(
    (skillName: string) => {
      const normalized = skillName.trim();
      if (!normalized) return;
      const lower = normalized.toLowerCase();

      if (selectedLowerMap.has(lower)) {
        onChange(value.filter((item) => item.trim().toLowerCase() !== lower));
      } else {
        onChange([...value, normalized]);
      }
    },
    [onChange, selectedLowerMap, value]
  );

  const addCustomSkill = useCallback(
    (customName: string) => {
      const normalized = customName.trim();
      if (!normalized) return;
      const lower = normalized.toLowerCase();

      if (selectedLowerMap.has(lower)) {
        setQuery('');
        return;
      }

      const canonicalMatch = ALL_SKILLS.find((skill) => skill.toLowerCase() === lower);
      onChange([...value, canonicalMatch ?? normalized]);
      setQuery('');
    },
    [onChange, selectedLowerMap, value]
  );

  const removeSkill = useCallback(
    (skillToRemove: string) => {
      const lower = skillToRemove.trim().toLowerCase();
      onChange(value.filter((item) => item.trim().toLowerCase() !== lower));
    },
    [onChange, value]
  );

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && query === '' && value.length > 0) {
      onChange(value.slice(0, -1));
      return;
    }

    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      openMenu();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (navItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % navItems.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (navItems.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? navItems.length - 1 : prev - 1));
      }
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (isOpen && activeIndex >= 0 && navItems[activeIndex]) {
        const target = navItems[activeIndex];
        if (target.kind === 'custom-add') {
          addCustomSkill(target.skill);
        } else {
          toggleSkill(target.skill);
        }
      } else if (trimmedQuery) {
        addCustomSkill(trimmedQuery);
      }
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }

    if (event.key === 'Tab') {
      closeMenu();
    }
  };

  const activeOptionId =
    isOpen && !isMobile && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined;

  const desktopDropdownPortal =
    isOpen && !isMobile && coords && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            data-lenis-prevent=""
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              top: coords.top !== undefined ? `${coords.top}px` : undefined,
              bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
              transformOrigin: coords.placedAbove ? 'bottom center' : 'top center',
            }}
            className={`z-[240] overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.32)] transition-[opacity,transform] duration-150 ease-out ${
              isVisible
                ? 'translate-y-0 scale-100 opacity-100'
                : coords.placedAbove
                  ? 'translate-y-1 scale-[0.98] opacity-0'
                  : '-translate-y-1 scale-[0.98] opacity-0'
            }`}
          >
            {value.length > 0 && (
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-inset)]/70 px-3 py-2 text-xs">
                <span className="font-medium text-[var(--text-secondary)]">
                  <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {value.length}
                  </strong>{' '}
                  {isId ? 'skill dipilih' : value.length === 1 ? 'skill selected' : 'skills selected'}
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onChange([])}
                  className="font-semibold text-[var(--sf-action)] transition-opacity hover:opacity-80"
                >
                  {isId ? 'Hapus semua' : 'Clear all'}
                </button>
              </div>
            )}

            <div
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-multiselectable="true"
              aria-label={resolvedAriaLabel}
              className="relative max-h-64 overflow-y-auto p-1.5 [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent]"
            >
              {navItems.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-[var(--text-muted)]">
                  {isId ? `Tidak ada skill yang cocok dengan "${trimmedQuery}"` : `No skills matching “${trimmedQuery}”`}
                </div>
              ) : (
                <>
                  {indexedTracks.map((group, groupIdx) => (
                    <div
                      key={group.track}
                      className={
                        groupIdx > 0 ? 'mt-1.5 border-t border-[var(--border-subtle)] pt-1.5' : ''
                      }
                    >
                      <div className="sticky top-0 z-10 rounded bg-[var(--bg-surface)]/95 px-2.5 py-1 text-xs font-semibold text-[var(--text-muted)]">
                        {translateSkillTrack(group.track, language)}
                      </div>
                      <div className="mt-0.5 space-y-0.5">
                        {group.skills.map(({ skill, index: itemIndex }) => {
                          const isHighlighted = itemIndex === activeIndex;
                          const isSelected = selectedLowerMap.has(skill.toLowerCase());

                          return (
                            <button
                              key={`${group.track}-${skill}`}
                              id={`${listboxId}-opt-${itemIndex}`}
                              data-nav-index={itemIndex}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onMouseEnter={() => setActiveIndex(itemIndex)}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => toggleSkill(skill)}
                              className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                                isHighlighted
                                  ? 'bg-[var(--sf-action-bg)]/12 text-[var(--text-primary)]'
                                  : isSelected
                                    ? 'bg-[var(--sf-action-bg)]/8 text-[var(--text-primary)] hover:bg-[var(--sf-action-bg)]/12'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--sf-action-bg)]/10 hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <span className="truncate text-[var(--text-primary)]">
                                {renderHighlightedSkill(skill, trimmedQuery)}
                              </span>
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                  isSelected
                                    ? 'sf-on-action border-[var(--sf-action)] bg-[var(--sf-action-bg)]'
                                    : 'border-[var(--border-strong)] bg-transparent'
                                }`}
                                aria-hidden="true"
                              >
                                {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {showCustomAdd && customAddIndex >= 0 && (
                    <button
                      key="__sf_custom_skill_add__"
                      id={`${listboxId}-opt-${customAddIndex}`}
                      data-nav-index={customAddIndex}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onMouseEnter={() => setActiveIndex(customAddIndex)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => addCustomSkill(trimmedQuery)}
                      className={`mt-1.5 flex w-full items-center gap-2 rounded border-t border-[var(--border-subtle)] px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        customAddIndex === activeIndex
                          ? 'bg-[var(--sf-action-bg)]/12 text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--sf-action-bg)]/10 hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                      <span className="truncate">
                        {isId ? `Tambah skill kustom "${trimmedQuery}"` : `Add custom skill “${trimmedQuery}”`}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-inset)]/60 px-3 py-1.5 text-xs text-[var(--text-muted)]">
              <span>{isId ? '↑↓ navigasi · Enter pilih' : '↑↓ navigate · Enter select'}</span>
              <span>{isId ? 'Esc tutup' : 'Esc close'}</span>
            </div>
          </div>,
          document.body
        )
      : null;

  const mobileSheetPicker = isMobile ? (
    <MobileSheet
      open={isOpen}
      onClose={closeMenu}
      variant="bottom"
      zIndexClass="z-[95]"
      title={resolvedAriaLabel}
      subtitle={
        value.length > 0
          ? isId
            ? `${value.length} skill dipilih`
            : `${value.length} ${value.length === 1 ? 'skill' : 'skills'} selected`
          : isId
            ? 'Cari atau jelajahi per kategori'
            : 'Search or browse by track'
      }
      footer={
        <div className="flex items-center gap-2.5">
          {value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="sf-btn-secondary h-11 shrink-0 px-4 text-xs"
            >
              {isId ? 'Hapus' : 'Clear'}
            </button>
          )}
          <button
            type="button"
            onClick={closeMenu}
            className="sf-btn-primary h-11 w-full text-sm"
          >
            {value.length > 0
              ? isId
                ? `Selesai (${value.length})`
                : `Done (${value.length})`
              : isId
                ? 'Selesai'
                : 'Done'}
          </button>
        </div>
      }
    >
      {/* Sticky Search + Selected Strip + Track Pills */}
      <div className="sticky top-0 z-10 -mx-4 -mt-4 space-y-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 pb-3 pt-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            ref={mobileSearchRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && showCustomAdd) {
                e.preventDefault();
                addCustomSkill(trimmedQuery);
              }
            }}
            placeholder={isId ? 'Cari 80+ skill atau tambah kustom...' : 'Search 80+ skills or add custom...'}
            aria-label={isId ? 'Cari skill' : 'Search skills'}
            className="h-11 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] pl-9 pr-9 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label={isId ? 'Hapus kata pencarian' : 'Clear search query'}
              onClick={() => {
                setQuery('');
                mobileSearchRef.current?.focus();
              }}
              className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {value.length > 0 && (
          <div className="sf-no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4">
            {value.map((skill) => (
              <span
                key={skill}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--sf-action)]/30 bg-[var(--sf-action-bg)]/10 px-2 py-0.5 text-xs font-medium text-[var(--text-primary)]"
              >
                <span>{skill}</span>
                <button
                  type="button"
                  aria-label={isId ? `Hapus ${skill}` : `Remove ${skill}`}
                  onClick={() => removeSkill(skill)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}

        {!lowerQuery && (
          <div
            className="sf-no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4"
            role="tablist"
            aria-label={isId ? 'Kategori skill' : 'Skill tracks'}
          >
            {(['All', ...TRACK_ENTRIES.map(([track]) => track)] as const).map((trackName) => {
              const active = mobileTrack === trackName;
              const displayTrackName =
                trackName === 'All'
                  ? isId
                    ? 'Semua'
                    : 'All'
                  : translateSkillTrack(trackName, language);
              return (
                <button
                  key={trackName}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileTrack(trackName)}
                  className={`inline-flex h-8 shrink-0 items-center rounded-md border px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--sf-action)]/45 bg-[var(--sf-action-bg)]/12 text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                  }`}
                >
                  {displayTrackName}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Touch-friendly 44px skill rows */}
      <div className="space-y-4 pt-3">
        {showCustomAdd && (
          <button
            type="button"
            onClick={() => addCustomSkill(trimmedQuery)}
            className="flex min-h-[44px] w-full items-center gap-2 rounded-md border border-[var(--sf-action)]/35 bg-[var(--sf-action-bg)]/10 px-3 py-2.5 text-left text-sm font-medium text-[var(--text-primary)]"
          >
            <Plus className="h-4 w-4 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
            <span className="truncate">
              {isId ? `Tambah skill kustom "${trimmedQuery}"` : `Add custom skill “${trimmedQuery}”`}
            </span>
          </button>
        )}

        {mobileTracks.length === 0 && !showCustomAdd ? (
          <div className="px-3 py-8 text-center text-sm text-[var(--text-muted)]">
            {isId ? `Tidak ada skill yang cocok dengan "${trimmedQuery}"` : `No skills matching “${trimmedQuery}”`}
          </div>
        ) : (
          mobileTracks.map((group) => (
            <div key={group.track} className="space-y-1.5">
              <p className="px-1 text-xs font-semibold text-[var(--text-muted)]">
                {translateSkillTrack(group.track, language)}
              </p>
              <div className="space-y-1">
                {group.skills.map((skill) => {
                  const isSelected = selectedLowerMap.has(skill.toLowerCase());
                  return (
                    <button
                      key={`${group.track}-${skill}`}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => toggleSkill(skill)}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-left text-sm font-medium transition-colors active:scale-[0.99] ${
                        isSelected
                          ? 'border-[var(--sf-action)]/40 bg-[var(--sf-action-bg)]/10 text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className="truncate text-[var(--text-primary)]">
                        {renderHighlightedSkill(skill, trimmedQuery)}
                      </span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          isSelected
                            ? 'sf-on-action border-[var(--sf-action)] bg-[var(--sf-action-bg)]'
                            : 'border-[var(--border-strong)] bg-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </MobileSheet>
  ) : null;

  return (
    <>
      <div
        ref={containerRef}
        role={isMobile ? 'button' : undefined}
        tabIndex={isMobile ? 0 : undefined}
        aria-haspopup={isMobile ? 'dialog' : undefined}
        aria-expanded={isMobile ? isOpen : undefined}
        aria-label={isMobile ? resolvedAriaLabel : undefined}
        onClick={() => {
          if (isMobile) {
            openMenu();
          } else {
            inputRef.current?.focus();
            if (!isOpen) openMenu();
          }
        }}
        onKeyDown={(e) => {
          if (isMobile && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            openMenu();
          }
        }}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-within:border-[var(--sf-action)] focus-within:ring-2 focus-within:ring-[var(--sf-action)]/20 ${
          compact ? 'min-h-10 px-2.5 py-1.5 sm:min-h-9 sm:py-1' : 'min-h-[42px] px-3 py-1.5 sm:min-h-[40px]'
        } ${className}`}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {visibleChips.map((skill) => (
            <span
              key={skill}
              className="inline-flex max-w-full items-center gap-1 rounded border border-[var(--sf-action)]/30 bg-[var(--sf-action-bg)]/10 px-2 py-0.5 text-[11.5px] font-medium text-[var(--text-primary)]"
            >
              <span className="truncate">{skill}</span>
              <button
                type="button"
                aria-label={isId ? `Hapus ${skill}` : `Remove ${skill}`}
                onClick={(e) => {
                  e.stopPropagation();
                  removeSkill(skill);
                }}
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}

          {hiddenChipCount > 0 && (
            <span className="inline-flex items-center rounded border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
              +{hiddenChipCount}
            </span>
          )}

          {isMobile ? (
            <span className="inline-flex min-w-0 items-center gap-1.5 py-0.5 text-xs text-[var(--text-muted)]">
              {value.length === 0 && (
                <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {value.length === 0
                  ? resolvedPlaceholder
                  : isId
                    ? 'Ketuk untuk pilih skill...'
                    : 'Tap to pick skills...'}
              </span>
            </span>
          ) : (
            <div className="flex min-w-[110px] flex-1 items-center gap-1.5">
              {value.length === 0 && (
                <Search
                  className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              )}
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                aria-controls={isOpen ? listboxId : undefined}
                aria-activedescendant={activeOptionId}
                aria-label={resolvedAriaLabel}
                value={query}
                onFocus={() => {
                  if (!isOpen) openMenu();
                }}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!isOpen) openMenu();
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder={
                  value.length === 0
                    ? resolvedPlaceholder
                    : isId
                      ? 'Tambah skill...'
                      : 'Add skill...'
                }
                className="sf-input-plain w-full min-w-0 bg-transparent py-0.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!isMobile && query && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={isId ? 'Hapus kata pencarian' : 'Clear search query'}
              onClick={(e) => {
                e.stopPropagation();
                setQuery('');
                inputRef.current?.focus();
              }}
              className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={isMobile ? -1 : 0}
            aria-label={
              isOpen
                ? isId
                  ? 'Tutup menu skill'
                  : 'Close skills menu'
                : isId
                  ? 'Buka menu skill'
                  : 'Open skills menu'
            }
            onClick={(e) => {
              e.stopPropagation();
              if (isMobile) {
                if (isOpen) closeMenu();
                else openMenu();
              } else if (isOpen) {
                closeMenu();
              } else {
                inputRef.current?.focus();
                openMenu();
              }
            }}
            className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                isOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
      {desktopDropdownPortal}
      {mobileSheetPicker}
    </>
  );
}
