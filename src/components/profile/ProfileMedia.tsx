'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/ToastProvider';
import { dataService } from '@/lib/supabaseClient';
import { validateAndModerateImage } from '@/lib/imageModeration';
import { CampusScene, type CampusVariant } from '@/components/campus/CampusScene';
import { ImageCropper } from './ImageCropper';

export const BANNER_PRESETS = [
  { id: 'preset:banner:0', label: 'Dawn Quad' },
  { id: 'preset:banner:1', label: 'Studio Dusk' },
  { id: 'preset:banner:2', label: 'Lecture Glow' },
  { id: 'preset:banner:3', label: 'Blue Hour' },
  { id: 'preset:banner:4', label: 'Foundry Sun' },
  { id: 'preset:banner:5', label: 'Garden Hall' },
];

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
      <CampusScene
        variant={(index % 6) as CampusVariant}
        className={className}
        scrim={false}
        label="Campus banner preset"
      />
    );
  }

  if (failed) {
    return (
      <CampusScene
        variant={0}
        className={className}
        scrim={false}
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
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl font-black text-white ${className}`}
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
      className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-sf-border bg-sf-raised font-black text-sf-foreground ${className}`}
    >
      {initials}
    </span>
  );
}

export function ProfileMediaEditor() {
  const { user, profile, updateProfile } = useAuth();
  const { notify } = useToast();
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [bannerUrl, setBannerUrl] = useState(profile?.banner_url || '');
  const [scanning, setScanning] = useState<'avatar' | 'banner' | null>(null);
  const [cropper, setCropper] = useState<{ kind: 'avatar' | 'banner'; src: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAvatarUrl(profile?.avatar_url || '');
    setBannerUrl(profile?.banner_url || '');
  }, [profile?.avatar_url, profile?.banner_url]);

  const persist = async (nextAvatar: string, nextBanner: string) => {
    if (!user) return;
    try {
      const avatar = nextAvatar.startsWith('data:')
        ? await dataService.uploadProfileImage(user.id, nextAvatar, 'avatar')
        : nextAvatar;
      const banner = nextBanner.startsWith('data:')
        ? await dataService.uploadProfileImage(user.id, nextBanner, 'banner')
        : nextBanner;
      await updateProfile({
        ...(profile ?? { id: user.id }),
        avatar_url: avatar,
        banner_url: banner,
      });
      setAvatarUrl(avatar);
      setBannerUrl(banner);
      notify({ title: 'Profile media updated', tone: 'success' });
    } catch {
      notify({ title: 'Could not save profile media', tone: 'error' });
    }
  };

  const handleFile = async (kind: 'avatar' | 'banner', file?: File) => {
    if (!file) return;
    setError(null);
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
    const nextAvatar = cropper.kind === 'avatar' ? dataUrl : avatarUrl;
    const nextBanner = cropper.kind === 'banner' ? dataUrl : bannerUrl;
    setAvatarUrl(nextAvatar);
    setBannerUrl(nextBanner);
    setCropper(null);
    void persist(nextAvatar, nextBanner);
  };

  const choosePreset = (kind: 'avatar' | 'banner', id: string) => {
    const nextAvatar = kind === 'avatar' ? id : avatarUrl;
    const nextBanner = kind === 'banner' ? id : bannerUrl;
    setAvatarUrl(nextAvatar);
    setBannerUrl(nextBanner);
    void persist(nextAvatar, nextBanner);
  };

  const clear = (kind: 'avatar' | 'banner') => {
    const nextAvatar = kind === 'avatar' ? '' : avatarUrl;
    const nextBanner = kind === 'banner' ? '' : bannerUrl;
    setAvatarUrl(nextAvatar);
    setBannerUrl(nextBanner);
    void persist(nextAvatar, nextBanner);
  };

  return (
    <section className="rounded-2xl border border-sf-border bg-sf-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-sf-foreground">Profile photos</h2>
          <p className="mt-0.5 text-[11px] text-sf-muted">
            Avatar + 16:5 banner. Every upload passes a campus safety check.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sf-emerald/30 bg-sf-emerald/10 px-2.5 py-1 text-[10px] font-bold text-sf-emerald-soft">
          <ShieldCheck className="h-3 w-3" />
          Safety filter on
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div className="relative overflow-hidden rounded-xl border border-sf-border">
          <div className="aspect-[16/5] w-full">
            <ProfileBanner url={bannerUrl} className="h-full w-full" />
          </div>
          {scanning === 'banner' && (
            <div className="absolute inset-0 flex items-center justify-center bg-sf-canvas/80 text-xs font-semibold text-sf-foreground backdrop-blur-sm">
              🛡️ Verifying campus safety standards...
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={bannerInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(event) => {
              void handleFile('banner', event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => bannerInput.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-foreground transition-colors hover:border-sf-border-strong"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Upload banner
          </button>
          {bannerUrl && (
            <button
              type="button"
              onClick={() => clear('banner')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-muted transition-colors hover:text-rose-400"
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
              <CampusScene variant={(index % 6) as CampusVariant} className="h-full w-full" scrim={false} />
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-sf-border pt-4">
          <div className="relative">
            <ProfileAvatar url={avatarUrl} name={profile?.full_name} size={64} />
            {scanning === 'avatar' && (
              <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-sf-canvas/80 text-[8px] font-bold text-sf-foreground backdrop-blur-sm">
                Checking...
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={avatarInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                void handleFile('avatar', event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => avatarInput.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-foreground transition-colors hover:border-sf-border-strong"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Upload avatar
            </button>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => clear('avatar')}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sf-border bg-sf-inset px-3 text-xs font-semibold text-sf-muted transition-colors hover:text-rose-400"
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
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-[11px] font-black text-white transition-transform active:scale-[0.95] ${
                avatarUrl === preset.id ? 'ring-2 ring-sf-action ring-offset-2 ring-offset-sf-surface' : ''
              }`}
            >
              {initialsFor(profile?.full_name)}
            </button>
          ))}
        </div>

        {scanning && (
          <p className="text-[11px] font-medium text-sf-muted">🛡️ Verifying campus safety standards...</p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
            {error}
          </p>
        )}
      </div>

      {cropper && (
        <ImageCropper
          src={cropper.src}
          aspect={cropper.kind === 'avatar' ? 1 : 16 / 5}
          title={cropper.kind === 'avatar' ? 'Crop your avatar' : 'Crop your banner'}
          outputWidth={cropper.kind === 'avatar' ? 640 : 1280}
          onCancel={() => setCropper(null)}
          onSave={handleCropped}
        />
      )}
    </section>
  );
}
