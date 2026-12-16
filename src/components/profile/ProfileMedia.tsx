'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/components/ui/ToastProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MEDIA_SPECS, prepareImageForCrop, uploadProfileMedia } from '@/lib/mediaUpload';
import { ImageCropper } from './ImageCropper';

export const BANNER_PRESETS = [
  { id: 'preset:banner:0', label: 'Warm Linen', labelId: 'Linen Hangat' },
  { id: 'preset:banner:1', label: 'Terracotta Ledger', labelId: 'Jurnal Terakota' },
  { id: 'preset:banner:2', label: 'Sage Study', labelId: 'Ruang Studi Sage' },
  { id: 'preset:banner:3', label: 'Charcoal Ink', labelId: 'Tinta Arang' },
  { id: 'preset:banner:4', label: 'Ochre Sketch', labelId: 'Sketsa Okra' },
  { id: 'preset:banner:5', label: 'Stone Grid', labelId: 'Kisi Batu' },
];

const PAPER_SWATCHES = [
  {
    lightBg: '#efe9df',
    darkBg: '#231f1b',
    lightRule: 'rgba(31, 27, 22, 0.06)',
    darkRule: 'rgba(239, 233, 222, 0.06)',
    accent: '#d94826',
    pattern: 'ruled' as const,
  },
  {
    lightBg: '#f4e4dc',
    darkBg: '#291c18',
    lightRule: 'rgba(217, 72, 38, 0.09)',
    darkRule: 'rgba(255, 94, 58, 0.11)',
    accent: '#d94826',
    pattern: 'ledger' as const,
  },
  {
    lightBg: '#e4ede6',
    darkBg: '#19231d',
    lightRule: 'rgba(22, 163, 74, 0.08)',
    darkRule: 'rgba(76, 195, 138, 0.09)',
    accent: '#16a34a',
    pattern: 'grid' as const,
  },
  {
    lightBg: '#e6e4df',
    darkBg: '#1a1918',
    lightRule: 'rgba(31, 27, 22, 0.07)',
    darkRule: 'rgba(239, 233, 222, 0.07)',
    accent: '#5e554a',
    pattern: 'ruled' as const,
  },
  {
    lightBg: '#f2ead9',
    darkBg: '#262016',
    lightRule: 'rgba(180, 83, 9, 0.09)',
    darkRule: 'rgba(245, 158, 11, 0.10)',
    accent: '#b45309',
    pattern: 'ledger' as const,
  },
  {
    lightBg: '#ece9e2',
    darkBg: '#1e1d1b',
    lightRule: 'rgba(31, 27, 22, 0.07)',
    darkRule: 'rgba(239, 233, 222, 0.07)',
    accent: '#7b7266',
    pattern: 'grid' as const,
  },
];

function CampusPaperBanner({
  variant,
  className = '',
  label,
}: {
  variant: number;
  className?: string;
  label?: string;
}) {
  const { theme } = useTheme();
  const { isId } = useLanguage();
  const isDark = theme === 'dark';
  const swatch = PAPER_SWATCHES[Math.abs(variant) % PAPER_SWATCHES.length];
  const rule = isDark ? swatch.darkRule : swatch.lightRule;
  const backgroundColor = isDark ? swatch.darkBg : swatch.lightBg;

  const backgroundImage =
    swatch.pattern === 'grid'
      ? `radial-gradient(circle at 82% 24%, color-mix(in srgb, ${swatch.accent} ${isDark ? '24%' : '18%'}, transparent), transparent 62%), linear-gradient(to right, ${rule} 1px, transparent 1px), linear-gradient(to bottom, ${rule} 1px, transparent 1px)`
      : `radial-gradient(circle at 84% 22%, color-mix(in srgb, ${swatch.accent} ${isDark ? '26%' : '20%'}, transparent), transparent 60%), repeating-linear-gradient(to bottom, transparent, transparent 19px, ${rule} 19px, ${rule} 20px)`;

  const backgroundSize = swatch.pattern === 'grid' ? '100% 100%, 24px 24px, 24px 24px' : undefined;

  return (
    <div
      role="img"
      aria-label={label ?? (isId ? 'Spanduk kertas studio kampus' : 'Campus studio paper banner')}
      className={`relative overflow-hidden ${className}`}
      style={{
        backgroundColor,
        backgroundImage,
        backgroundSize,
      }}
    >
      {swatch.pattern === 'ledger' && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-7 w-px opacity-45"
          style={{ backgroundColor: swatch.accent }}
        />
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-4 top-3 h-2 w-2 rounded-full opacity-55"
        style={{ backgroundColor: swatch.accent }}
      />
    </div>
  );
}

export const AVATAR_PRESETS = [
  { id: 'preset:avatar:0', label: 'Ember', labelId: 'Bara', color: '#E04826' },
  { id: 'preset:avatar:1', label: 'Indigo', labelId: 'Nila', color: '#4F46E5' },
  { id: 'preset:avatar:2', label: 'Jade', labelId: 'Giok', color: '#047857' },
  { id: 'preset:avatar:3', label: 'Gold', labelId: 'Emas', color: '#B45309' },
  { id: 'preset:avatar:4', label: 'Violet', labelId: 'Violet', color: '#7C3AED' },
  { id: 'preset:avatar:5', label: 'Rose', labelId: 'Mawar', color: '#BE123C' },
];

export function initialsFor(name?: string | null): string {
  if (!name) return 'SF';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function ProfileBanner({
  url,
  className = '',
}: {
  url?: string | null;
  className?: string;
}) {
  const { isId } = useLanguage();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!url) {
    return <div className={`bg-sf-raised ${className}`} aria-hidden="true" />;
  }

  if (url.startsWith('preset:banner:')) {
    const index = Number(url.split(':')[2]) || 0;
    return (
      <CampusPaperBanner
        variant={index}
        className={className}
        label={isId ? 'Preset spanduk kampus' : 'Campus banner preset'}
      />
    );
  }

  if (failed) {
    return (
      <CampusPaperBanner
        variant={0}
        className={className}
        label={isId ? 'Cadangan spanduk kampus' : 'Campus banner fallback'}
      />
    );
  }

  return (
    <Image
      src={url}
      alt=""
      width={1200}
      height={400}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

export function ProfileAvatar({
  url,
  name,
  size = 48,
  className = '',
}: {
  url?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
}) {
  const { isId } = useLanguage();
  const initials = initialsFor(name);
  const style = { width: size, height: size };
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (url?.startsWith('preset:avatar:')) {
    const index = Number(url.split(':')[2]) || 0;
    const preset = AVATAR_PRESETS[index % AVATAR_PRESETS.length];
    return (
      <span
        style={{ ...style, backgroundColor: preset.color }}
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl font-semibold text-[var(--sf-foreground)] ${className}`}
      >
        {initials}
      </span>
    );
  }

  if (url && !failed) {
    return (
      <Image
        src={url}
        alt={
          name
            ? isId
              ? `Foto profil ${name}`
              : `${name}'s profile photo`
            : isId
              ? 'Foto profil'
              : 'Profile photo'
        }
        width={size}
        height={size}
        style={style}
        loading="lazy"
        unoptimized
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-xl object-cover ${className}`}
      />
    );
  }

  return (
    <span
      style={style}
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-sf-border bg-sf-raised font-semibold text-sf-foreground ${className}`}
    >
      {initials}
    </span>
  );
}

export function ProfileMediaEditor() {
  const { user, profile, updateProfile, refreshProfile } = useAuth();
  const { isId } = useLanguage();
  const { notify } = useToast();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [bannerUrl, setBannerUrl] = useState(profile?.banner_url || '');
  const [scanning, setScanning] = useState<'avatar' | 'banner' | null>(null);
  const [uploadingKind, setUploadingKind] = useState<'avatar' | 'banner' | null>(null);
  const [isSavingMedia, setIsSavingMedia] = useState(false);
  const [cropper, setCropper] = useState<{ kind: 'avatar' | 'banner'; src: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const lastPasteKindRef = useRef<'avatar' | 'banner'>('avatar');

  useEffect(() => {
    setAvatarUrl(profile?.avatar_url || '');
    setBannerUrl(profile?.banner_url || '');
  }, [profile?.avatar_url, profile?.banner_url]);

  const persistPresetsOrClear = async (nextAvatar: string, nextBanner: string) => {
    if (!user) return;
    setError(null);
    setIsSavingMedia(true);
    try {
      await updateProfile({
        ...(profile ?? { id: user.id }),
        avatar_url: nextAvatar,
        banner_url: nextBanner,
      });
      setAvatarUrl(nextAvatar);
      setBannerUrl(nextBanner);
      notify({ title: isId ? 'Media profil diperbarui' : 'Profile media updated', tone: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.';
      setError(message);
      notify({
        title: isId ? 'Gagal menyimpan media profil' : 'Could not save profile media',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsSavingMedia(false);
    }
  };

  const uploadMediaFileOrCropped = async (
    kind: 'avatar' | 'banner',
    fileOrDataUrl: File | string
  ) => {
    if (!user) return;
    setError(null);
    setUploadingKind(kind);
    setIsSavingMedia(true);
    try {
      const publicUrl = await uploadProfileMedia(user.id, fileOrDataUrl, kind);
      if (kind === 'avatar') {
        setAvatarUrl(publicUrl);
      } else {
        setBannerUrl(publicUrl);
      }
      await refreshProfile();
      notify({
        title:
          kind === 'avatar'
            ? isId
              ? 'Avatar diperbarui'
              : 'Avatar updated'
            : isId
              ? 'Spanduk diperbarui'
              : 'Banner updated',
        description: isId ? 'Disimpan ke profil kampusmu.' : 'Saved to your campus profile.',
        tone: 'success',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : isId ? 'Silakan coba lagi.' : 'Please try again.';
      setError(message);
      notify({
        title: isId ? 'Gagal mengunggah media profil' : 'Could not upload profile media',
        description: message,
        tone: 'error',
      });
    } finally {
      setUploadingKind(null);
      setIsSavingMedia(false);
    }
  };

  const handleFile = async (kind: 'avatar' | 'banner', file?: File) => {
    if (!file) return;
    setError(null);
    setScanning(kind);
    const prepared = await prepareImageForCrop(file, kind);
    setScanning(null);

    if (!prepared.ok) {
      setError(prepared.error);
      notify({ title: isId ? 'Unggahan diblokir' : 'Upload blocked', description: prepared.error, tone: 'error' });
      return;
    }

    if (prepared.mode === 'gif') {
      await uploadMediaFileOrCropped(kind, prepared.file);
      return;
    }

    setCropper({ kind, src: prepared.dataUrl });
  };

  useEffect(() => {
    if (!user) return;
    const onPaste = (event: ClipboardEvent) => {
      if (cropper || isSavingMedia || scanning) return;
      const items = event.clipboardData?.items;
      let pastedFile: File | null = null;
      if (items) {
        for (let i = 0; i < items.length; i += 1) {
          const item = items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            pastedFile = item.getAsFile();
            if (pastedFile) break;
          }
        }
      }
      if (!pastedFile && event.clipboardData?.files?.length) {
        const candidate = event.clipboardData.files[0];
        if (candidate?.type?.startsWith('image/')) pastedFile = candidate;
      }
      if (!pastedFile) return;

      event.preventDefault();
      const targetKind: 'avatar' | 'banner' =
        !avatarUrl && bannerUrl
          ? 'avatar'
          : avatarUrl && !bannerUrl
            ? 'banner'
            : lastPasteKindRef.current;
      void handleFile(targetKind, pastedFile);
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avatarUrl, bannerUrl, cropper, isSavingMedia, scanning, user]);

  const handleCropped = (dataUrl: string) => {
    if (!cropper) return;
    const { kind } = cropper;
    setCropper(null);
    void uploadMediaFileOrCropped(kind, dataUrl);
  };

  const choosePreset = (kind: 'avatar' | 'banner', id: string) => {
    const nextAvatar = kind === 'avatar' ? id : avatarUrl;
    const nextBanner = kind === 'banner' ? id : bannerUrl;
    setAvatarUrl(nextAvatar);
    setBannerUrl(nextBanner);
    void persistPresetsOrClear(nextAvatar, nextBanner);
  };

  const clear = (kind: 'avatar' | 'banner') => {
    const nextAvatar = kind === 'avatar' ? '' : avatarUrl;
    const nextBanner = kind === 'banner' ? '' : bannerUrl;
    setAvatarUrl(nextAvatar);
    setBannerUrl(nextBanner);
    void persistPresetsOrClear(nextAvatar, nextBanner);
  };

  return (
    <section className="rounded-2xl border border-sf-border bg-sf-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-sf-foreground">
            {isId ? 'Foto profil' : 'Profile photos'}
          </h2>
          <p className="mt-0.5 text-xs text-sf-muted">
            {isId ? 'Spanduk' : 'Banner'} ({MEDIA_SPECS.banner.requirementHint}) ·{' '}
            {isId ? 'Avatar' : 'Avatar'} ({MEDIA_SPECS.avatar.requirementHint}).
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-emerald/30 bg-sf-emerald/10 px-2.5 py-1 text-xs font-medium text-sf-emerald-soft">
          <ShieldCheck className="h-3.5 w-3.5" />
          {isId ? 'Filter keamanan aktif' : 'Safety filter on'}
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div className="relative overflow-hidden rounded-xl border border-sf-border">
          <div className="aspect-[16/5] w-full">
            <ProfileBanner url={bannerUrl} className="h-full w-full" />
          </div>
          {(scanning === 'banner' || uploadingKind === 'banner') && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-sf-canvas/80 text-xs font-medium text-sf-foreground backdrop-blur-sm">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {scanning === 'banner'
                ? isId
                  ? 'Memeriksa standar keamanan kampus...'
                  : 'Verifying campus safety standards...'
                : isId
                  ? 'Mengunggah spanduk...'
                  : 'Uploading banner...'}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={bannerInput}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            onChange={(event) => {
              void handleFile('banner', event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={isSavingMedia || Boolean(scanning)}
            onClick={() => bannerInput.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-medium text-sf-foreground transition-colors hover:border-sf-border-strong disabled:opacity-60"
          >
            {uploadingKind === 'banner' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" />
            )}
            {uploadingKind === 'banner'
              ? isId
                ? 'Mengunggah...'
                : 'Uploading...'
              : isId
                ? 'Unggah spanduk'
                : 'Upload banner'}
          </button>
          {bannerUrl && (
            <button
              type="button"
              onClick={() => clear('banner')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-medium text-sf-muted transition-colors hover:text-[var(--sf-maroon)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {isId ? 'Hapus' : 'Remove'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-6 gap-2">
          {BANNER_PRESETS.map((preset, index) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => choosePreset('banner', preset.id)}
              title={isId ? preset.labelId : preset.label}
              aria-label={isId ? `Gunakan spanduk ${preset.labelId}` : `Use ${preset.label} banner`}
              className={`h-10 overflow-hidden rounded-lg border transition-transform active:scale-[0.97] ${
                bannerUrl === preset.id ? 'border-sf-action ring-1 ring-sf-action' : 'border-sf-border'
              }`}
            >
              <CampusPaperBanner variant={index} className="h-full w-full" />
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-sf-border pt-4">
          <div className="relative">
            <ProfileAvatar url={avatarUrl} name={profile?.full_name} size={64} />
            {(scanning === 'avatar' || uploadingKind === 'avatar') && (
              <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-sf-canvas/80 text-xs font-medium text-sf-foreground backdrop-blur-sm">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={avatarInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={(event) => {
                void handleFile('avatar', event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={isSavingMedia || Boolean(scanning)}
              onClick={() => avatarInput.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-medium text-sf-foreground transition-colors hover:border-sf-border-strong disabled:opacity-60"
            >
              {uploadingKind === 'avatar' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              {uploadingKind === 'avatar'
                ? isId
                  ? 'Mengunggah...'
                  : 'Uploading...'
                : isId
                  ? 'Unggah avatar'
                  : 'Upload avatar'}
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => clear('avatar')}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-medium text-sf-muted transition-colors hover:text-[var(--sf-maroon)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {isId ? 'Hapus' : 'Remove'}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {AVATAR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => choosePreset('avatar', preset.id)}
              title={isId ? preset.labelId : preset.label}
              aria-label={isId ? `Gunakan gaya avatar ${preset.labelId}` : `Use ${preset.label} avatar style`}
              style={{ backgroundColor: preset.color }}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold text-[var(--sf-foreground)] transition-transform active:scale-[0.95] ${
                avatarUrl === preset.id ? 'ring-2 ring-sf-action ring-offset-2 ring-offset-sf-surface' : ''
              }`}
            >
              {initialsFor(profile?.full_name)}
            </button>
          ))}
        </div>

        {(scanning || isSavingMedia) && (
          <p className="text-xs font-medium text-sf-muted">
            {scanning
              ? isId
                ? 'Memeriksa standar keamanan kampus...'
                : 'Verifying campus safety standards...'
              : isId
                ? 'Menyimpan media profil...'
                : 'Saving profile media...'}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-[var(--sf-maroon)]">
            {error}
          </p>
        )}
      </div>

      {cropper && (
        <ImageCropper
          src={cropper.src}
          aspect={MEDIA_SPECS[cropper.kind].aspect}
          title={
            cropper.kind === 'avatar'
              ? isId
                ? 'Potong foto profilmu'
                : 'Crop your profile photo'
              : isId
                ? 'Potong spanduk profilmu'
                : 'Crop your profile banner'
          }
          outputWidth={MEDIA_SPECS[cropper.kind].outputWidth}
          minWidth={MEDIA_SPECS[cropper.kind].minWidth}
          minHeight={MEDIA_SPECS[cropper.kind].minHeight}
          onCancel={() => setCropper(null)}
          onSave={handleCropped}
        />
      )}
    </section>
  );
}
