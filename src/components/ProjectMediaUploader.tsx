'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { FileImage, ImagePlus, Loader2, Maximize2, SlidersHorizontal, Trash2, Upload } from 'lucide-react';
import {
  MEDIA_SPECS,
  formatBytesCompact,
  prepareImageForCrop,
  preparePosterForUpload,
  uploadProjectBanner,
  uploadProjectPoster,
} from '@/lib/mediaUpload';
import { ImageCropper } from '@/components/profile/ImageCropper';
import { PosterLightboxModal } from '@/components/ui/PosterLightboxModal';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/components/ui/ToastProvider';

export type ProjectMediaMode = 'banner' | 'poster' | 'both';

interface ProjectMediaUploaderProps {
  userId: string;
  projectId?: string;
  bannerUrl: string;
  posterUrl: string;
  onChangeBannerUrl: (next: string) => void;
  onChangePosterUrl: (next: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
  onError?: (message: string | null) => void;
}

function inferInitialMode(bannerUrl: string, posterUrl: string): ProjectMediaMode {
  if (bannerUrl && posterUrl) return 'both';
  if (posterUrl) return 'poster';
  return 'banner';
}

/**
 * Flat, segmented project media uploader supporting:
 * - Wide 16:5 Cover Banner (cropped cleanly via ImageCropper)
 * - Uncropped vertical Event / Oprec Poster (natural portrait ratio preserved via object-contain)
 * - Both simultaneously
 */
export function ProjectMediaUploader({
  userId,
  projectId,
  bannerUrl,
  posterUrl,
  onChangeBannerUrl,
  onChangePosterUrl,
  onUploadingChange,
  disabled = false,
  onError,
}: ProjectMediaUploaderProps) {
  const { isId } = useLanguage();
  const { notify } = useToast();
  const bannerInputId = useId();
  const posterInputId = useId();
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const posterInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<ProjectMediaMode>(() =>
    inferInitialMode(bannerUrl, posterUrl)
  );
  const [bannerCropSrc, setBannerCropSrc] = useState<string | null>(null);
  const [posterCropSrc, setPosterCropSrc] = useState<string | null>(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isUploadingPoster, setIsUploadingPoster] = useState(false);
  const [bannerDragOver, setBannerDragOver] = useState(false);
  const [posterDragOver, setPosterDragOver] = useState(false);
  const [posterDimensions, setPosterDimensions] = useState<{ width: number; height: number } | null>(null);
  const [isPosterLightboxOpen, setIsPosterLightboxOpen] = useState(false);
  const lastFocusedSlotRef = useRef<'banner' | 'poster'>('banner');

  // Sync mode when editing an existing project whose URLs hydrate asynchronously
  useEffect(() => {
    if (bannerUrl && posterUrl) {
      setMode('both');
    } else if (posterUrl && !bannerUrl && mode === 'banner') {
      setMode('poster');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(bannerUrl), Boolean(posterUrl)]);

  useEffect(() => {
    onUploadingChange?.(isUploadingBanner || isUploadingPoster);
  }, [isUploadingBanner, isUploadingPoster, onUploadingChange]);

  const uploadPreparedBanner = async (fileOrDataUrl: File | string) => {
    if (!userId) return;
    onError?.(null);
    setIsUploadingBanner(true);
    try {
      const publicUrl = await uploadProjectBanner(userId, fileOrDataUrl, projectId);
      onChangeBannerUrl(publicUrl);
      notify({
        title: isId ? 'Spanduk proyek diunggah' : 'Cover banner uploaded',
        tone: 'success',
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengunggah spanduk proyek.'
            : 'Could not upload cover banner.';
      onError?.(message);
      notify({
        title: isId ? 'Unggah spanduk gagal' : 'Banner upload failed',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleBannerFile = useCallback(async (file?: File) => {
    if (!file || !userId) return;
    onError?.(null);
    setIsUploadingBanner(true);
    const prepared = await prepareImageForCrop(file, 'project-banner');
    setIsUploadingBanner(false);

    if (!prepared.ok) {
      onError?.(prepared.error);
      notify({
        title: isId ? 'Unggahan spanduk diblokir' : 'Banner upload blocked',
        description: prepared.error,
        tone: 'error',
      });
      return;
    }

    if (prepared.wasCompressed && prepared.originalBytes && prepared.finalBytes) {
      notify({
        title: isId ? 'Gambar dikompres otomatis' : 'Image auto-compressed',
        description: `${formatBytesCompact(prepared.originalBytes)} → ${formatBytesCompact(prepared.finalBytes)}`,
        tone: 'info',
      });
    }

    if (prepared.mode === 'gif') {
      await uploadPreparedBanner(prepared.file);
      return;
    }

    setBannerCropSrc(prepared.dataUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isId, notify, onError, userId]);

  const uploadPreparedPosterDataUrl = async (dataUrl: string) => {
    if (!userId) return;
    onError?.(null);
    setIsUploadingPoster(true);
    try {
      const publicUrl = await uploadProjectPoster(userId, dataUrl, projectId);
      onChangePosterUrl(publicUrl);
      notify({
        title: isId ? 'Poster diperbarui' : 'Poster updated',
        tone: 'success',
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengunggah poster proyek.'
            : 'Could not upload project poster.';
      onError?.(message);
      notify({
        title: isId ? 'Unggah poster gagal' : 'Poster upload failed',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsUploadingPoster(false);
    }
  };

  const handlePosterFile = useCallback(async (file?: File) => {
    if (!file || !userId) return;
    onError?.(null);
    setIsUploadingPoster(true);
    try {
      const prepared = await preparePosterForUpload(file);
      if (!prepared.ok) {
        onError?.(prepared.error);
        notify({
          title: isId ? 'Unggahan poster diblokir' : 'Poster upload blocked',
          description: prepared.error,
          tone: 'error',
        });
        return;
      }

      const publicUrl = await uploadProjectPoster(userId, prepared.file, projectId);
      setPosterDimensions({ width: prepared.width, height: prepared.height });
      onChangePosterUrl(publicUrl);
      notify({
        title: isId ? 'Poster proyek diunggah' : 'Event poster uploaded',
        description:
          prepared.wasCompressed && prepared.originalBytes && prepared.finalBytes
            ? isId
              ? `Dikompres otomatis (${formatBytesCompact(prepared.originalBytes)} → ${formatBytesCompact(prepared.finalBytes)})`
              : `Auto-compressed (${formatBytesCompact(prepared.originalBytes)} → ${formatBytesCompact(prepared.finalBytes)})`
            : undefined,
        tone: 'success',
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : isId
            ? 'Gagal mengunggah poster proyek.'
            : 'Could not upload project poster.';
      onError?.(message);
      notify({
        title: isId ? 'Unggah poster gagal' : 'Poster upload failed',
        description: message,
        tone: 'error',
      });
    } finally {
      setIsUploadingPoster(false);
    }
  }, [isId, notify, onChangePosterUrl, onError, projectId, userId]);

  // Global clipboard paste (Ctrl+V / Cmd+V) to upload an image directly
  useEffect(() => {
    if (disabled || !userId) return;
    const onPaste = (event: ClipboardEvent) => {
      if (bannerCropSrc || posterCropSrc || isPosterLightboxOpen) return;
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
        if (candidate?.type?.startsWith('image/')) {
          pastedFile = candidate;
        }
      }
      if (!pastedFile) return;

      event.preventDefault();
      if (mode === 'poster') {
        void handlePosterFile(pastedFile);
      } else if (mode === 'banner') {
        void handleBannerFile(pastedFile);
      } else {
        const target =
          !bannerUrl && posterUrl
            ? 'banner'
            : bannerUrl && !posterUrl
              ? 'poster'
              : lastFocusedSlotRef.current;
        if (target === 'poster') {
          void handlePosterFile(pastedFile);
        } else {
          void handleBannerFile(pastedFile);
        }
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [
    bannerCropSrc,
    bannerUrl,
    disabled,
    handleBannerFile,
    handlePosterFile,
    isPosterLightboxOpen,
    mode,
    posterCropSrc,
    posterUrl,
    userId,
  ]);

  const showBanner = mode === 'banner' || mode === 'both';
  const showPoster = mode === 'poster' || mode === 'both';

  const modeOptions: Array<{ id: ProjectMediaMode; label: string; attached?: boolean }> = [
    {
      id: 'banner',
      label: isId ? 'Spanduk Sampul' : 'Cover Banner',
      attached: Boolean(bannerUrl),
    },
    {
      id: 'poster',
      label: isId ? 'Poster Acara / Oprec' : 'Event / Oprec Poster',
      attached: Boolean(posterUrl),
    },
    {
      id: 'both',
      label: isId ? 'Keduanya' : 'Both',
      attached: Boolean(bannerUrl && posterUrl),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Flat Segmented Media Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={isId ? 'Pilihan media proyek' : 'Project media format'}
          className="inline-flex rounded-md border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] p-1"
        >
          {modeOptions.map((option) => {
            const active = mode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                disabled={disabled}
                onClick={() => setMode(option.id)}
                className={`inline-flex h-8 items-center gap-1.5 rounded px-3 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--sf-surface)] text-[var(--sf-foreground)] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[var(--sf-border-strong)]'
                    : 'text-[var(--sf-text-muted)] hover:text-[var(--sf-foreground)]'
                }`}
              >
                <span>{option.label}</span>
                {option.attached && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--sf-action-bg)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--sf-text-muted)]">
          <kbd className="rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--sf-foreground)]">
            Ctrl+V
          </kbd>
          <span>{isId ? 'tempel gambar' : 'paste image'}</span>
        </span>
      </div>

      {/* Upload Panes — Flat Layout with Hairline Separators */}
      <div className={showBanner && showPoster ? 'divide-y divide-[var(--sf-border)]' : ''}>
        {showBanner && (
          <div className={showPoster ? 'pb-5' : ''}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div
                onDragOver={(event) => {
                  if (disabled || isUploadingBanner) return;
                  event.preventDefault();
                  setBannerDragOver(true);
                }}
                onDragLeave={() => setBannerDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setBannerDragOver(false);
                  if (disabled || isUploadingBanner) return;
                  const dropped = event.dataTransfer.files?.[0];
                  if (dropped) void handleBannerFile(dropped);
                }}
                onClick={() => {
                  lastFocusedSlotRef.current = 'banner';
                  if (!disabled && !isUploadingBanner && !bannerUrl) {
                    bannerInputRef.current?.click();
                  }
                }}
                className={`relative aspect-[16/5] w-full shrink-0 overflow-hidden rounded-lg border transition-colors sm:w-64 ${
                  bannerDragOver
                    ? 'border-[var(--sf-action)] bg-[var(--sf-action-subtle)]'
                    : bannerUrl
                      ? 'border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)]'
                      : 'border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] hover:border-[var(--sf-action)] cursor-pointer'
                }`}
              >
                {bannerUrl ? (
                  <Image
                    src={bannerUrl}
                    alt={isId ? 'Pratinjau spanduk sampul' : 'Cover banner preview'}
                    width={480}
                    height={150}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-1 text-[var(--sf-text-muted)]">
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-medium">
                      {bannerDragOver
                        ? isId
                          ? 'Lepas untuk unggah'
                          : 'Drop to upload'
                        : isId
                          ? 'Tarik, klik, atau Ctrl+V'
                          : 'Drop, click, or Ctrl+V'}
                    </span>
                  </div>
                )}
                {isUploadingBanner && (
                  <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-[var(--sf-canvas)]/85 text-xs font-medium text-[var(--sf-foreground)]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {isId ? 'Mengunggah...' : 'Uploading...'}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="text-xs font-medium text-[var(--sf-foreground)]">
                    {isId ? 'Spanduk Sampul Lebar' : 'Wide Cover Banner'}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--sf-text-muted)]">
                    {MEDIA_SPECS['project-banner'].requirementHint} ·{' '}
                    {isId ? 'JPG, PNG, WebP, atau GIF' : 'JPG, PNG, WebP, or GIF'}
                  </p>
                </div>

                <input
                  ref={bannerInputRef}
                  id={bannerInputId}
                  type="file"
                  disabled={disabled || isUploadingBanner}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(event) => {
                    void handleBannerFile(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={disabled || isUploadingBanner}
                    onClick={() => {
                      lastFocusedSlotRef.current = 'banner';
                      bannerInputRef.current?.click();
                    }}
                    className="sf-btn-secondary h-9 rounded-md px-3 text-xs cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingBanner ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isUploadingBanner
                      ? isId
                        ? 'Mengunggah...'
                        : 'Uploading...'
                      : bannerUrl
                        ? isId
                          ? 'Ganti spanduk'
                          : 'Replace banner'
                        : isId
                          ? 'Unggah spanduk'
                          : 'Upload banner'}
                  </button>

                  {bannerUrl && !isUploadingBanner && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onChangeBannerUrl('')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[var(--sf-text-muted)] transition-colors hover:text-[var(--sf-maroon)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {isId ? 'Hapus' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {showPoster && (
          <div className={showBanner ? 'pt-5' : ''}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div
                onDragOver={(event) => {
                  if (disabled || isUploadingPoster) return;
                  event.preventDefault();
                  setPosterDragOver(true);
                }}
                onDragLeave={() => setPosterDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setPosterDragOver(false);
                  if (disabled || isUploadingPoster) return;
                  const dropped = event.dataTransfer.files?.[0];
                  if (dropped) void handlePosterFile(dropped);
                }}
                onClick={() => {
                  lastFocusedSlotRef.current = 'poster';
                  if (disabled || isUploadingPoster) return;
                  if (posterUrl) {
                    setIsPosterLightboxOpen(true);
                  } else {
                    posterInputRef.current?.click();
                  }
                }}
                className={`group relative flex h-60 w-44 shrink-0 items-center justify-center overflow-hidden rounded-lg border p-1.5 transition-colors ${
                  posterDragOver
                    ? 'border-[var(--sf-action)] bg-[var(--sf-action-subtle)]'
                    : posterUrl
                      ? 'border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] hover:border-[var(--sf-action)] cursor-zoom-in'
                      : 'border-dashed border-[var(--sf-border-strong)] bg-[var(--sf-surface-subtle)] hover:border-[var(--sf-action)] cursor-pointer'
                }`}
              >
                {posterUrl ? (
                  <>
                    <Image
                      src={posterUrl}
                      alt={isId ? 'Pratinjau poster proyek' : 'Event poster preview'}
                      width={240}
                      height={320}
                      loading="lazy"
                      className="h-full w-full rounded object-contain"
                    />
                    <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded border border-[var(--sf-border-strong)] bg-[var(--sf-surface)]/95 px-1.5 py-0.5 text-xs font-medium text-[var(--sf-foreground)] transition-colors group-hover:border-[var(--sf-action)]">
                      <Maximize2 className="h-3 w-3 text-[var(--sf-action)]" aria-hidden="true" />
                      {isId ? 'Perbesar' : 'Zoom'}
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1.5 px-3 text-center text-[var(--sf-text-muted)]">
                    <FileImage className="h-5 w-5" aria-hidden="true" />
                    <span className="text-xs font-medium">
                      {posterDragOver
                        ? isId
                          ? 'Lepas poster di sini'
                          : 'Drop poster here'
                        : isId
                          ? 'Tarik, klik, atau Ctrl+V'
                          : 'Drop, click, or Ctrl+V'}
                    </span>
                    <span className="text-xs text-[var(--sf-text-quiet)]">
                      3:4 · 4:5 · A4
                    </span>
                  </div>
                )}
                {isUploadingPoster && (
                  <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-[var(--sf-canvas)]/85 text-xs font-medium text-[var(--sf-foreground)]">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {isId ? 'Mengunggah...' : 'Uploading...'}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2 sm:pt-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-medium text-[var(--sf-foreground)]">
                      {isId ? 'Poster / Flyer Vertikal' : 'Vertical Poster / Flyer'}
                    </p>
                    {posterUrl && posterDimensions && (
                      <span className="font-mono text-xs tabular-nums text-[var(--sf-text-quiet)]">
                        {posterDimensions.width}×{posterDimensions.height} px
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--sf-text-quiet)]">
                    {MEDIA_SPECS['project-poster'].requirementHint} ·{' '}
                    {isId ? 'JPG, PNG, WebP' : 'JPG, PNG, WebP'}
                  </p>
                </div>

                <input
                  ref={posterInputRef}
                  id={posterInputId}
                  type="file"
                  disabled={disabled || isUploadingPoster}
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    void handlePosterFile(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={disabled || isUploadingPoster}
                    onClick={() => {
                      lastFocusedSlotRef.current = 'poster';
                      posterInputRef.current?.click();
                    }}
                    className="sf-btn-secondary h-9 rounded-md px-3 text-xs cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingPoster ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isUploadingPoster
                      ? isId
                        ? 'Mengunggah...'
                        : 'Uploading...'
                      : posterUrl
                        ? isId
                          ? 'Ganti poster'
                          : 'Replace poster'
                        : isId
                          ? 'Unggah poster'
                          : 'Upload poster'}
                  </button>

                  {posterUrl && !isUploadingPoster && (
                    <>
                      <button
                        type="button"
                        onClick={() => setPosterCropSrc(posterUrl)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] px-2.5 text-xs font-medium text-[var(--sf-foreground)] transition-colors hover:border-[var(--sf-action)] cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                        {isId ? 'Edit' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPosterLightboxOpen(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--sf-border-strong)] bg-[var(--sf-surface)] px-2.5 text-xs font-medium text-[var(--sf-foreground)] transition-colors hover:border-[var(--sf-action)] cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5 text-[var(--sf-action)]" aria-hidden="true" />
                        {isId ? 'Pratinjau' : 'Inspect'}
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setPosterDimensions(null);
                          onChangePosterUrl('');
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[var(--sf-text-muted)] transition-colors hover:text-[var(--sf-maroon)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {isId ? 'Hapus' : 'Remove'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {bannerCropSrc && (
        <ImageCropper
          src={bannerCropSrc}
          aspect={MEDIA_SPECS['project-banner'].aspect}
          title={isId ? 'Edit spanduk proyek' : 'Edit project banner'}
          outputWidth={MEDIA_SPECS['project-banner'].outputWidth}
          minWidth={MEDIA_SPECS['project-banner'].minWidth}
          minHeight={MEDIA_SPECS['project-banner'].minHeight}
          onCancel={() => setBannerCropSrc(null)}
          onSave={(croppedDataUrl) => {
            setBannerCropSrc(null);
            void uploadPreparedBanner(croppedDataUrl);
          }}
        />
      )}

      {posterCropSrc && (
        <ImageCropper
          src={posterCropSrc}
          aspect={
            posterDimensions && posterDimensions.height > 0
              ? posterDimensions.width / posterDimensions.height
              : MEDIA_SPECS['project-poster'].aspect
          }
          title={isId ? 'Edit poster proyek' : 'Edit project poster'}
          outputWidth={MEDIA_SPECS['project-poster'].outputWidth}
          minWidth={MEDIA_SPECS['project-poster'].minWidth}
          minHeight={MEDIA_SPECS['project-poster'].minHeight}
          onCancel={() => setPosterCropSrc(null)}
          onSave={(croppedDataUrl) => {
            setPosterCropSrc(null);
            void uploadPreparedPosterDataUrl(croppedDataUrl);
          }}
        />
      )}

      {posterUrl && (
        <PosterLightboxModal
          isOpen={isPosterLightboxOpen}
          src={posterUrl}
          alt={isId ? 'Pratinjau poster proyek' : 'Event poster preview'}
          title={isId ? 'Pratinjau Poster / Flyer' : 'Event Poster / Flyer Preview'}
          onClose={() => setIsPosterLightboxOpen(false)}
        />
      )}
    </div>
  );
}
