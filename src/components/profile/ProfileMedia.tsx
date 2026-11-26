'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import { validateAndModerateImage } from '@/lib/imageModeration';
import { MAX_MEDIA_BYTES, uploadProfileMedia, validateMediaBlob } from '@/lib/mediaUpload';
import { ImageCropper } from './ImageCropper';

export const BANNER_PRESETS = [
  { id: 'preset:banner:0', label: 'Warm Linen' },
  { id: 'preset:banner:1', label: 'Terracotta Ledger' },
  { id: 'preset:banner:2', label: 'Sage Study' },
  { id: 'preset:banner:3', label: 'Charcoal Ink' },
  { id: 'preset:banner:4', label: 'Ochre Sketch' },
  { id: 'preset:banner:5', label: 'Stone Grid' },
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
      aria-label={label ?? 'Campus studio paper banner'}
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
  { id: 'preset:avatar:0', label: 'Ember', color: '#E04826' },
  { id: 'preset:avatar:1', label: 'Indigo', color: '#4F46E5' },
  { id: 'preset:avatar:2', label: 'Jade', color: '#047857' },
  { id: 'preset:avatar:3', label: 'Gold', color: '#B45309' },
  { id: 'preset:avatar:4', label: 'Violet', color: '#7C3AED' },
  { id: 'preset:avatar:5', label: 'Rose', color: '#BE123C' },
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
        label="Campus banner preset"
      />
    );
  }

  if (failed) {
    return (
      <CampusPaperBanner
        variant={0}
        className={className}
        label="Campus banner fallback"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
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
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl font-semibold text-white ${className}`}
      >
        {initials}
      </span>
    );
  }

  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name ? `${name}'s profile photo` : 'Profile photo'}
        style={style}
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
      notify({ title: 'Profile media updated', tone: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Please try again.';
      setError(message);
      notify({ title: 'Could not save profile media', description: message, tone: 'error' });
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
        title: kind === 'avatar' ? 'Avatar updated' : 'Banner updated',
        description: 'Saved to your campus profile.',
        tone: 'success',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Please try again.';
      setError(message);
      notify({ title: 'Could not upload profile media', description: message, tone: 'error' });
    } finally {
      setUploadingKind(null);
      setIsSavingMedia(false);
    }
  };

  const handleFile = async (kind: 'avatar' | 'banner', file?: File) => {
    if (!file) return;
    setError(null);

    if (file.size > MAX_MEDIA_BYTES) {
      const message = 'Image must be 5MB or smaller.';
      setError(message);
      notify({ title: 'Upload blocked', description: message, tone: 'error' });
      return;
    }

    if (/svg/i.test(file.type) || /\.svg$/i.test(file.name)) {
      const message = 'SVG uploads are not allowed. Use JPG, PNG, WebP, or GIF.';
      setError(message);
      notify({ title: 'Upload blocked', description: message, tone: 'error' });
      return;
    }

    // Bypass canvas cropper for GIFs so animated frames remain intact.
    if (file.type === 'image/gif' || /\.gif$/i.test(file.name)) {
      try {
        const detectedMime = await validateMediaBlob(file, file.name);
        if (detectedMime !== 'image/gif') {
          throw new Error('Selected file is not a valid GIF image.');
        }
        await uploadMediaFileOrCropped(kind, file);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Invalid GIF upload.';
        setError(message);
        notify({ title: 'Upload blocked', description: message, tone: 'error' });
      }
      return;
    }

    setScanning(kind);
    const result = await validateAndModerateImage(file);
    setScanning(null);
    if (!result.ok) {
      setError(result.error);
      notify({ title: 'Upload blocked', description: result.error, tone: 'error' });
      return;
    }
    setCropper({ kind, src: result.dataUrl });
  };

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
          <h2 className="text-sm font-semibold text-sf-foreground">Profile photos</h2>
          <p className="mt-0.5 text-xs text-sf-muted">
            Avatar and 16:5 banner. Every upload passes a campus safety check.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-emerald/30 bg-sf-emerald/10 px-2.5 py-1 text-[11px] font-medium text-sf-emerald-soft">
          <ShieldCheck className="h-3.5 w-3.5" />
          Safety filter on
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
              {scanning === 'banner' ? 'Verifying campus safety standards...' : 'Uploading banner...'}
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
            {uploadingKind === 'banner' ? 'Uploading...' : 'Upload banner'}
          </button>
          {bannerUrl && (
            <button
              type="button"
              onClick={() => clear('banner')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-medium text-sf-muted transition-colors hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>

        <div className="grid grid-cols-6 gap-2">
          {BANNER_PRESETS.map((preset, index) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => choosePreset('banner', preset.id)}
              title={preset.label}
              aria-label={`Use ${preset.label} banner`}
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
              <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-sf-canvas/80 text-[10px] font-medium text-sf-foreground backdrop-blur-sm">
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
              {uploadingKind === 'avatar' ? 'Uploading...' : 'Upload avatar'}
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => clear('avatar')}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-medium text-sf-muted transition-colors hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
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
              title={preset.label}
              aria-label={`Use ${preset.label} avatar style`}
              style={{ backgroundColor: preset.color }}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-[11px] font-semibold text-white transition-transform active:scale-[0.95] ${
                avatarUrl === preset.id ? 'ring-2 ring-sf-action ring-offset-2 ring-offset-sf-surface' : ''
              }`}
            >
              {initialsFor(profile?.full_name)}
            </button>
          ))}
        </div>

        {(scanning || isSavingMedia) && (
          <p className="text-xs font-medium text-sf-muted">
            {scanning ? 'Verifying campus safety standards...' : 'Saving profile media...'}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}
      </div>

      {cropper && (
        <ImageCropper
          src={cropper.src}
          aspect={cropper.kind === 'avatar' ? 1 : 16 / 5}
          title={cropper.kind === 'avatar' ? 'Crop your avatar' : 'Crop your banner'}
          outputWidth={cropper.kind === 'avatar' ? 512 : 1280}
          onCancel={() => setCropper(null)}
          onSave={handleCropped}
        />
      )}
    </section>
  );
}
