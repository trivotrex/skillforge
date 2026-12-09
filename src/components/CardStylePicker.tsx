'use client';

import React from 'react';
import { BadgeCheck, Check, Crown, Palette, Sparkles, Wand2 } from 'lucide-react';
import {
  CARD_EFFECTS,
  CARD_THEMES,
  calculateCardStylePriceIdr,
  getCardThemeSpec,
  type CardEffectId,
  type CardThemeId,
} from '@/lib/cardThemes';
import { formatIdr } from '@/lib/pricing';
import { CardStyleWrapper } from '@/components/CardStyleWrapper';
import { useLanguage } from '@/context/LanguageContext';
import {
  translateCardEffect,
  translateCardThemeName,
  translateCardThemeTagline,
  translateCategory,
} from '@/lib/i18n';

interface CardStylePickerProps {
  theme: CardThemeId;
  effects: CardEffectId[];
  onChangeTheme: (next: CardThemeId) => void;
  onChangeEffects: (next: CardEffectId[]) => void;
  isAdmin?: boolean;
  previewTitle?: string;
  previewCategory?: string;
  previewOfficial?: boolean;
  previewOfficialLabel?: string;
  compact?: boolean;
}

const COMBO_PRESETS: Array<{
  label: string;
  labelId: string;
  theme: CardThemeId;
  effects: CardEffectId[];
}> = [
  { label: 'Classic', labelId: 'Klasik', theme: 'default', effects: [] },
  { label: 'Ember + Sparks', labelId: 'Bara + Percikan', theme: 'ember-forge', effects: ['glisten', 'floating-sparks'] },
  { label: 'Royal Glisten', labelId: 'Kilau Royal', theme: 'gilded-royal', effects: ['glisten', 'neon-glow', 'starfield-twinkle'] },
  { label: 'Cyber Beam 3D', labelId: 'Sinar Siber 3D', theme: 'cyber-neon', effects: ['animated-border', 'tilt-3d'] },
  { label: 'Prism Hologram', labelId: 'Hologram Prisma', theme: 'hologram-prism', effects: ['shimmer-foil', 'glisten', 'starfield-twinkle'] },
  { label: 'Aurora Dream', labelId: 'Mimpi Aurora', theme: 'aurora-veil', effects: ['aurora-wave', 'neon-glow'] },
];

export function CardStylePicker({
  theme,
  effects,
  onChangeTheme,
  onChangeEffects,
  isAdmin = false,
  previewTitle,
  previewCategory = 'Startup / MVP',
  previewOfficial = false,
  previewOfficialLabel,
  compact = false,
}: CardStylePickerProps) {
  const { language, isId } = useLanguage();
  const totalPrice = calculateCardStylePriceIdr(theme, effects, { isAdmin });
  const regularPrice = calculateCardStylePriceIdr(theme, effects, { isAdmin: false });
  const activeThemeSpec = getCardThemeSpec(theme);
  const resolvedPreviewTitle = previewTitle || (isId ? 'Proyek Kampusmu' : 'Your Campus Project');
  const resolvedOfficialLabel = previewOfficialLabel || (isId ? 'Resmi' : 'Official');
  const localizedActiveThemeName = translateCardThemeName(
    activeThemeSpec.id,
    activeThemeSpec.name,
    language
  );

  const toggleEffect = (id: CardEffectId) => {
    if (effects.includes(id)) {
      onChangeEffects(effects.filter((item) => item !== id));
    } else {
      onChangeEffects([...effects, id]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header + Price Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--sf-action)]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {isId ? 'Tema Kartu & Add-On Animasi' : 'Card Theme & Animation Add-Ons'}
          </span>
          {isAdmin && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--sf-emerald-soft)]">
              <Crown className="h-2.5 w-2.5" aria-hidden="true" />
              {isId ? 'Gratis untuk Admin' : 'Free for Admin'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          {isAdmin && regularPrice > 0 ? (
            <>
              <span className="text-[var(--text-muted)] line-through">{formatIdr(regularPrice)}</span>
              <span className="font-semibold text-[var(--sf-emerald-soft)]">Rp 0</span>
            </>
          ) : totalPrice > 0 ? (
            <span className="rounded-lg border border-[var(--sf-action)]/35 bg-[var(--sf-action)]/10 px-2 py-0.5 font-semibold text-[var(--sf-action)]">
              {formatIdr(totalPrice)} {isId ? 'sekali bayar' : 'one-time'}
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">{isId ? 'Gratis' : 'Free'}</span>
          )}
        </div>
      </div>

      {/* Live Interactive Card Preview */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            {isId ? 'Pratinjau langsung' : 'Live preview'} · {localizedActiveThemeName}
            {effects.length > 0 ? ` + ${effects.length} FX` : ''}
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {COMBO_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  onChangeTheme(preset.theme);
                  onChangeEffects(preset.effects);
                }}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isId ? preset.labelId : preset.label}
              </button>
            ))}
          </div>
        </div>

        <CardStyleWrapper
          themeId={theme}
          effects={effects}
          className="border-sf-border bg-sf-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                SF
              </span>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                {translateCategory(previewCategory, language)}
              </span>
            </div>
            {previewOfficial && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--sf-emerald-soft)]">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                {resolvedOfficialLabel}
              </span>
            )}
          </div>
          <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
            {resolvedPreviewTitle}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {isId
              ? 'Tampil menonjol di Peluang & Jelajahi dengan permukaan kustom, tepian bercahaya, dan FX animasi.'
              : 'Stand out on Opportunities & Explore with custom surfaces, glowing rims, and animated FX.'}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
            <span>{isId ? '2 peran terbuka' : '2 open roles'}</span>
            <span className="font-semibold text-[var(--sf-action)]">
              {isId ? 'Lihat peran →' : 'View roles →'}
            </span>
          </div>
        </CardStyleWrapper>
      </div>

      {/* Card Themes Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
            {isId ? '1. Pilih Tema Kartu' : '1. Choose Card Theme'}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">
            {CARD_THEMES.length} {isId ? 'tema' : 'themes'}
          </span>
        </div>
        <div className={`grid gap-2 ${compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'}`}>
          {CARD_THEMES.map((item) => {
            const selected = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTheme(item.id)}
                className={`group relative flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-[var(--sf-action)] bg-[var(--sf-action)]/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]/70 hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    aria-hidden="true"
                    className="h-5 w-10 rounded-md border border-black/15 shadow-xs"
                    style={{ background: item.swatchGradient }}
                  />
                  {selected && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sf-action)] text-white">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
                  {translateCardThemeName(item.id, item.name, language)}
                </p>
                <p className="mt-0.5 line-clamp-1 text-[10px] text-[var(--text-muted)]">
                  {translateCardThemeTagline(item.id, item.tagline, language)}
                </p>
                <span className="mt-1.5 font-mono text-[10px] font-semibold tabular-nums text-[var(--text-secondary)]">
                  {item.priceIdr === 0
                    ? isId
                      ? 'Gratis'
                      : 'Free'
                    : isAdmin
                      ? isId
                        ? 'Gratis · Admin'
                        : 'Free · Admin'
                      : formatIdr(item.priceIdr)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stackable Animation & FX Add-Ons */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <Wand2 className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
            {isId
              ? '2. Tumpuk Add-On Animasi (pilih kombinasi apa saja)'
              : '2. Stack Animation Add-Ons (pick any combo)'}
          </span>
          {effects.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeEffects([])}
              className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--sf-action)] cursor-pointer"
            >
              {isId ? `Hapus FX (${effects.length})` : `Clear FX (${effects.length})`}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CARD_EFFECTS.map((fx) => {
            const active = effects.includes(fx.id);
            const localizedFx = translateCardEffect(fx, language);
            return (
              <button
                key={fx.id}
                type="button"
                onClick={() => toggleEffect(fx.id)}
                aria-pressed={active}
                className={`flex items-start justify-between gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--sf-action)] bg-[var(--sf-action)]/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]/60 hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Sparkles
                      className={`h-3 w-3 shrink-0 ${
                        active ? 'text-[var(--sf-action)]' : 'text-[var(--text-muted)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {localizedFx.name}
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--text-muted)]">
                      {localizedFx.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                    {localizedFx.description}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
                      active
                        ? 'border-[var(--sf-action)] bg-[var(--sf-action)] text-white'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {active && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                  </span>
                  <span className="font-mono text-[10px] font-semibold tabular-nums text-[var(--text-muted)]">
                    {isAdmin ? (isId ? 'Gratis' : 'Free') : `+${formatIdr(fx.priceIdr)}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
