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
import { Check, ChevronDown, Plus, Search } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

export interface SelectOptionGroup {
  label: string;
  options: SelectOption[];
}

export interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options?: SelectOption[];
  groups?: SelectOptionGroup[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  allowCustom?: boolean;
  customOptionLabel?: string;
  /** When true, selecting "Other" commits "Other" directly instead of opening the cramped popover input, allowing a parent form to reveal an inline input. */
  otherInlineMode?: boolean;
  size?: 'sm' | 'md';
  variant?: 'surface' | 'inset';
  className?: string;
  menuClassName?: string;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
}

interface MenuCoords {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  placedAbove: boolean;
}

type FlatNavItem =
  | { kind: 'option'; option: SelectOption; groupLabel?: string }
  | { kind: 'custom-create'; customValue: string };

const CUSTOM_ITEM_OPTION_VALUE = '__sf_custom_create__';

function findNextEnabledIndex(
  items: FlatNavItem[],
  startIndex: number,
  direction: 1 | -1
): number {
  if (items.length === 0) return -1;
  let index = startIndex;
  for (let step = 0; step < items.length; step += 1) {
    index = (index + direction + items.length) % items.length;
    const candidate = items[index];
    if (candidate.kind === 'custom-create' || !candidate.option.disabled) {
      return index;
    }
  }
  return -1;
}

function findEdgeEnabledIndex(items: FlatNavItem[], edge: 'first' | 'last'): number {
  if (items.length === 0) return -1;
  if (edge === 'first') {
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item.kind === 'custom-create' || !item.option.disabled) return i;
    }
    return -1;
  }
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (item.kind === 'custom-create' || !item.option.disabled) return i;
  }
  return -1;
}

/**
 * Portal-rendered, keyboard-accessible select & searchable combobox styled with
 * Cosmic Forge (Dark) and Warm Travertine (Light) semantic surface tokens.
 */
export function CustomSelect({
  value,
  onChange,
  options,
  groups,
  placeholder,
  searchable,
  searchPlaceholder,
  allowCustom = false,
  customOptionLabel,
  otherInlineMode = false,
  size = 'md',
  variant = 'surface',
  className = '',
  menuClassName = '',
  disabled = false,
  ariaLabel,
  id,
}: CustomSelectProps) {
  const { isId } = useLanguage();
  const resolvedPlaceholder = placeholder ?? (isId ? 'Pilih opsi' : 'Select an option');
  const resolvedSearchPlaceholder = searchPlaceholder ?? (isId ? 'Cari opsi...' : 'Search options...');
  const resolvedCustomOptionLabel = customOptionLabel ?? (isId ? 'Masukkan nilai kustom...' : 'Enter custom value...');
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [customEntryOpen, setCustomEntryOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  // Normalize ungrouped options and grouped sections into a unified list
  const allSections = useMemo<Array<{ label?: string; options: SelectOption[] }>>(() => {
    const sections: Array<{ label?: string; options: SelectOption[] }> = [];
    if (options && options.length > 0) {
      sections.push({ options });
    }
    if (groups && groups.length > 0) {
      for (const group of groups) {
        if (group.options.length > 0) {
          sections.push({ label: group.label, options: group.options });
        }
      }
    }
    return sections;
  }, [groups, options]);

  const allFlatOptions = useMemo(
    () => allSections.flatMap((section) => section.options),
    [allSections]
  );

  const totalOptionsCount = allFlatOptions.length;
  const isSearchable = searchable ?? (totalOptionsCount > 6 || allowCustom);

  const selectedOption = useMemo(
    () => allFlatOptions.find((opt) => opt.value === value),
    [allFlatOptions, value]
  );

  const displayLabel = useMemo(() => {
    if (selectedOption) return selectedOption.label;
    if (value && value.trim().length > 0) return value;
    return resolvedPlaceholder;
  }, [resolvedPlaceholder, selectedOption, value]);

  const isPlaceholderShown = !selectedOption && (!value || value.trim().length === 0);

  const trimmedQuery = query.trim();

  const filteredSections = useMemo(() => {
    if (!trimmedQuery) return allSections;
    const lower = trimmedQuery.toLowerCase();
    return allSections
      .map((section) => ({
        label: section.label,
        options: section.options.filter(
          (opt) =>
            opt.label.toLowerCase().includes(lower) ||
            opt.value.toLowerCase().includes(lower) ||
            (opt.hint && opt.hint.toLowerCase().includes(lower))
        ),
      }))
      .filter((section) => section.options.length > 0);
  }, [allSections, trimmedQuery]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const lower = trimmedQuery.toLowerCase();
    return allFlatOptions.some(
      (opt) => opt.label.toLowerCase() === lower || opt.value.toLowerCase() === lower
    );
  }, [allFlatOptions, trimmedQuery]);

  const showCustomCreateOption = Boolean(allowCustom && trimmedQuery.length > 0 && !hasExactMatch);

  const { indexedSections, customCreateIndex, navItems } = useMemo(() => {
    const items: FlatNavItem[] = [];
    const sectionsWithIndex = filteredSections.map((section) => ({
      label: section.label,
      options: section.options.map((option) => {
        const index = items.length;
        items.push({ kind: 'option', option, groupLabel: section.label });
        return { option, index };
      }),
    }));
    let createIdx = -1;
    if (showCustomCreateOption) {
      createIdx = items.length;
      items.push({ kind: 'custom-create', customValue: trimmedQuery });
    }
    return {
      indexedSections: sectionsWithIndex,
      customCreateIndex: createIdx,
      navItems: items,
    };
  }, [filteredSections, showCustomCreateOption, trimmedQuery]);

  const computeCoords = useCallback((): MenuCoords | null => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === 'undefined') return null;
    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const desiredWidth = Math.min(Math.max(rect.width, 240), viewportW - 16);
    const left = Math.max(8, Math.min(rect.left, viewportW - desiredWidth - 8));

    const spaceBelow = viewportH - rect.bottom - 10;
    const spaceAbove = rect.top - 10;
    const measuredHeight = menuRef.current?.offsetHeight ?? 280;
    const placedAbove = spaceBelow < Math.min(measuredHeight, 250) && spaceAbove > spaceBelow;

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
    const next = computeCoords();
    if (next) setCoords(next);
  }, [computeCoords]);

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    setIsVisible(false);
    setQuery('');
    setCustomEntryOpen(false);
    setCustomDraft('');
    setActiveIndex(-1);
    if (returnFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    const initialCoords = computeCoords();
    if (initialCoords) setCoords(initialCoords);
    setQuery('');
    setCustomEntryOpen(false);
    setCustomDraft(selectedOption ? '' : value || '');
    const selectedIdx = allFlatOptions.findIndex((opt) => opt.value === value && !opt.disabled);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setIsOpen(true);
  }, [allFlatOptions, computeCoords, disabled, selectedOption, value]);

  // Measure position and reveal with CSS transition on open
  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const raf = requestAnimationFrame(() => {
      updatePosition();
      setIsVisible(true);
      if (customEntryOpen) {
        customInputRef.current?.focus();
      } else if (isSearchable) {
        searchInputRef.current?.focus();
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [customEntryOpen, isOpen, isSearchable, updatePosition]);

  // Re-anchor on query/list changes so bottom-anchored menus never drift
  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, navItems.length, customEntryOpen, updatePosition]);

  // Scroll, resize, and click-outside listeners while open
  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => updatePosition();
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      closeMenu(false);
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [closeMenu, isOpen, updatePosition]);

  // Keep activeIndex valid when filtered list changes
  useEffect(() => {
    if (!isOpen) return;
    if (navItems.length === 0) {
      setActiveIndex(-1);
      return;
    }
    if (activeIndex < 0 || activeIndex >= navItems.length) {
      const firstEnabled = findEdgeEnabledIndex(navItems, 'first');
      setActiveIndex(firstEnabled);
    }
  }, [activeIndex, isOpen, navItems]);

  // Scroll highlighted option into view during keyboard navigation
  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    const activeEl = menuRef.current?.querySelector<HTMLElement>(
      `[data-nav-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  const commitOption = useCallback(
    (item: FlatNavItem) => {
      if (item.kind === 'custom-create') {
        onChange(item.customValue);
        closeMenu(true);
        return;
      }
      if (item.option.disabled) return;

      if (allowCustom && !otherInlineMode && item.option.value.trim().toLowerCase() === 'other') {
        const seedDraft =
          !selectedOption && value && value.trim().toLowerCase() !== 'other' ? value : '';
        setCustomDraft(seedDraft);
        setCustomEntryOpen(true);
        requestAnimationFrame(() => {
          customInputRef.current?.focus();
        });
        return;
      }

      onChange(item.option.value);
      closeMenu(true);
    },
    [allowCustom, closeMenu, onChange, otherInlineMode, selectedOption, value]
  );

  const commitCustomDraft = useCallback(() => {
    const trimmed = customDraft.trim();
    if (!trimmed) {
      onChange('Other');
    } else {
      onChange(trimmed);
    }
    closeMenu(true);
  }, [closeMenu, customDraft, onChange]);

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (!isOpen) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((prev) => findNextEnabledIndex(navItems, prev, 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((prev) =>
          findNextEnabledIndex(navItems, prev < 0 ? 0 : prev, -1)
        );
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(findEdgeEnabledIndex(navItems, 'first'));
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(findEdgeEnabledIndex(navItems, 'last'));
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (activeIndex >= 0 && navItems[activeIndex]) {
          commitOption(navItems[activeIndex]);
        }
        break;
      case 'Escape':
        event.preventDefault();
        closeMenu(true);
        break;
      case 'Tab':
        closeMenu(false);
        break;
    }
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((prev) => findNextEnabledIndex(navItems, prev, 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((prev) =>
          findNextEnabledIndex(navItems, prev < 0 ? 0 : prev, -1)
        );
        break;
      case 'Enter':
        event.preventDefault();
        if (activeIndex >= 0 && navItems[activeIndex]) {
          commitOption(navItems[activeIndex]);
        } else if (showCustomCreateOption) {
          onChange(trimmedQuery);
          closeMenu(true);
        }
        break;
      case 'Escape':
        event.preventDefault();
        closeMenu(true);
        break;
      case 'Tab':
        closeMenu(false);
        break;
    }
  };

  const sizeClass = size === 'sm' ? 'h-9' : 'h-10';
  const variantClass =
    variant === 'inset' ? 'bg-[var(--bg-inset)]' : 'bg-[var(--bg-surface)]';
  const activeOptionId =
    isOpen && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined;

  const menuPortal =
    isOpen && coords && typeof document !== 'undefined'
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
            className={`z-[240] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1 text-[var(--text-primary)] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.32)] transition-[opacity,transform] duration-150 ease-out ${
              isVisible
                ? 'translate-y-0 scale-100 opacity-100'
                : coords.placedAbove
                  ? 'translate-y-1 scale-[0.98] opacity-0'
                  : '-translate-y-1 scale-[0.98] opacity-0'
            } ${menuClassName}`}
          >
            {customEntryOpen ? (
              <div className="space-y-2 p-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {isId ? 'Nilai kustom' : 'Custom value'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomEntryOpen(false);
                      requestAnimationFrame(() => {
                        if (isSearchable) searchInputRef.current?.focus();
                      });
                    }}
                    className="text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {isId ? 'Kembali ke daftar' : 'Back to list'}
                  </button>
                </div>
                <input
                  ref={customInputRef}
                  type="text"
                  value={customDraft}
                  onChange={(e) => setCustomDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitCustomDraft();
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setCustomEntryOpen(false);
                    } else if (e.key === 'Tab') {
                      closeMenu(false);
                    }
                  }}
                  placeholder={resolvedCustomOptionLabel}
                  className="h-9 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/20"
                />
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChange('Other');
                      closeMenu(true);
                    }}
                    className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                  >
                    {isId ? 'Gunakan "Lainnya"' : 'Use “Other”'}
                  </button>
                  <button
                    type="button"
                    onClick={commitCustomDraft}
                    className="sf-on-action rounded-md bg-[var(--sf-action)] px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-[var(--sf-action-hover)]"
                  >
                    {isId ? 'Terapkan' : 'Apply'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {isSearchable && (
                  <div className="mb-1.5 px-0.5 pt-0.5">
                    <div className="relative flex items-center">
                      <Search
                        className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]"
                        aria-hidden="true"
                      />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          setActiveIndex(0);
                        }}
                        onKeyDown={handleSearchKeyDown}
                        placeholder={resolvedSearchPlaceholder}
                        aria-label={resolvedSearchPlaceholder}
                        aria-controls={listboxId}
                        aria-activedescendant={activeOptionId}
                        className="h-8 w-full rounded-md border border-[var(--sf-field-border)] bg-[var(--sf-field-bg)] pl-8 pr-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sf-action)] focus:outline-none focus:ring-2 focus:ring-[var(--sf-action)]/20"
                      />
                    </div>
                  </div>
                )}

                <div
                  id={listboxId}
                  role="listbox"
                  aria-label={ariaLabel || resolvedPlaceholder}
                  className="max-h-64 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent]"
                >
                  {navItems.length === 0 ? (
                    <div className="px-2.5 py-4 text-center text-xs text-[var(--text-muted)]">
                      {isId ? 'Tidak ada opsi yang cocok' : 'No matching options'}
                    </div>
                  ) : (
                    <>
                      {indexedSections.map((section, sectionIdx) => (
                        <div
                          key={section.label ?? `section-${sectionIdx}`}
                          className={sectionIdx > 0 ? 'mt-1.5 border-t border-[var(--border-subtle)] pt-1.5' : ''}
                        >
                          {section.label && (
                            <div className="px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                              {section.label}
                            </div>
                          )}
                          {section.options.map(({ option, index: itemIndex }) => {
                            const isHighlighted = itemIndex === activeIndex;
                            const isSelected = option.value === value;
                            return (
                              <button
                                key={`${section.label ?? 'default'}-${option.value}`}
                                id={`${listboxId}-opt-${itemIndex}`}
                                data-nav-index={itemIndex}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                aria-disabled={option.disabled || undefined}
                                disabled={option.disabled}
                                onMouseEnter={() => {
                                  if (!option.disabled) setActiveIndex(itemIndex);
                                }}
                                onClick={() =>
                                  commitOption({
                                    kind: 'option',
                                    option,
                                    groupLabel: section.label,
                                  })
                                }
                                className={`flex w-full items-center justify-between gap-2 rounded px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                                  option.disabled
                                    ? 'cursor-not-allowed opacity-45'
                                    : isHighlighted
                                      ? 'bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                                      : 'text-[var(--text-secondary)] hover:bg-[var(--sf-action)]/10 hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[var(--text-primary)]">
                                    {option.label}
                                  </span>
                                  {option.hint && (
                                    <span className="mt-0.5 block truncate text-[11px] font-normal text-[var(--text-muted)]">
                                      {option.hint}
                                    </span>
                                  )}
                                </span>
                                {isSelected && (
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ))}

                      {showCustomCreateOption && customCreateIndex >= 0 && (
                        <button
                          key={CUSTOM_ITEM_OPTION_VALUE}
                          id={`${listboxId}-opt-${customCreateIndex}`}
                          data-nav-index={customCreateIndex}
                          type="button"
                          role="option"
                          aria-selected={false}
                          onMouseEnter={() => setActiveIndex(customCreateIndex)}
                          onClick={() =>
                            commitOption({
                              kind: 'custom-create',
                              customValue: trimmedQuery,
                            })
                          }
                          className={`mt-1 flex w-full items-center gap-2 rounded border-t border-[var(--border-subtle)] px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                            customCreateIndex === activeIndex
                              ? 'bg-[var(--sf-action)]/12 text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--sf-action)]/10 hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--sf-action)]" aria-hidden="true" />
                          <span className="truncate">
                            {isId ? `Gunakan "${trimmedQuery}"` : `Use “${trimmedQuery}”`}
                          </span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={activeOptionId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => {
          if (isOpen) closeMenu(false);
          else openMenu();
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`inline-flex items-center justify-between gap-2 rounded-md border border-[var(--sf-field-border)] px-3 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-visible:border-[var(--sf-action)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sf-action)]/25 disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${variantClass} ${className}`}
      >
        <span
          className={`truncate ${
            isPlaceholderShown ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
          }`}
        >
          {displayLabel}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {menuPortal}
    </>
  );
}

/**
 * Convenience wrapper around CustomSelect with `searchable={true}` enabled by default.
 */
export function SearchableSelect({
  searchable = true,
  ...props
}: CustomSelectProps) {
  return <CustomSelect searchable={searchable} {...props} />;
}
