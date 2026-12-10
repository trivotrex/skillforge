'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Minus, Move, Plus, RotateCcw, X } from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useLanguage } from '@/context/LanguageContext';

interface ImageCropperProps {
  src: string;
  aspect: number;
  title: string;
  outputWidth?: number;
  minWidth?: number;
  minHeight?: number;
  onCancel: () => void;
  onSave: (dataUrl: string) => void;
}

interface Size {
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function distanceBetween(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function ImageCropper({
  src,
  aspect,
  title,
  outputWidth = 1280,
  minWidth,
  minHeight,
  onCancel,
  onSave,
}: ImageCropperProps) {
  const { isId } = useLanguage();
  const previewRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Active pointers for smooth single-pointer drag AND two-finger pinch-to-zoom
  const pointersRef = useRef<Map<number, Point>>(new Map());
  const dragOriginRef = useRef<{
    pointerX: number;
    pointerY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const pinchOriginRef = useRef<{
    startDist: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
    startMidX: number;
    startMidY: number;
  } | null>(null);

  const [viewportSize, setViewportSize] = useState<Size>({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState<Size | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const outputHeight = Math.round(outputWidth / aspect);
  const isSquare = Math.abs(aspect - 1) < 0.05;
  const aspectLabel = isSquare ? '1:1' : Math.abs(aspect - 16 / 5) < 0.05 ? '16:5' : `${aspect.toFixed(2)}:1`;

  // Lock body scroll while cropper modal is open
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Resolve natural image dimensions reliably
  useEffect(() => {
    let active = true;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSaveError(null);

    const existing = imgRef.current;
    if (existing && existing.complete && existing.naturalWidth > 0 && existing.naturalHeight > 0) {
      setNaturalSize({ width: existing.naturalWidth, height: existing.naturalHeight });
      return () => {
        active = false;
      };
    }

    const loader = new Image();
    loader.onload = () => {
      if (!active) return;
      const w = loader.naturalWidth || loader.width;
      const h = loader.naturalHeight || loader.height;
      if (w > 0 && h > 0) {
        setNaturalSize({ width: w, height: h });
      }
    };
    loader.src = src;

    return () => {
      active = false;
    };
  }, [src, aspect]);

  // Measure exact pixel dimensions of the aspect-locked crop viewport
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };

    measure();
    const raf = requestAnimationFrame(measure);
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', measure);
      };
    }

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  const getDisplayMetrics = useCallback(
    (targetZoom: number) => {
      const vpW = viewportSize.width;
      const vpH = viewportSize.height;
      if (vpW <= 0 || vpH <= 0) {
        return { displayW: 0, displayH: 0, maxPanX: 0, maxPanY: 0, coverScale: 1 };
      }

      const natW = naturalSize?.width || vpW;
      const natH = naturalSize?.height || vpH;

      const coverScale = Math.max(vpW / natW, vpH / natH);
      const displayW = natW * coverScale * targetZoom;
      const displayH = natH * coverScale * targetZoom;
      const maxPanX = Math.max(0, (displayW - vpW) / 2);
      const maxPanY = Math.max(0, (displayH - vpH) / 2);

      return { displayW, displayH, maxPanX, maxPanY, coverScale };
    },
    [naturalSize, viewportSize.height, viewportSize.width]
  );

  const { displayW, displayH, maxPanX, maxPanY, coverScale } = getDisplayMetrics(zoom);

  const clampPanForZoom = useCallback(
    (nextX: number, nextY: number, targetZoom: number): Point => {
      const metrics = getDisplayMetrics(targetZoom);
      return {
        x: clamp(nextX, -metrics.maxPanX, metrics.maxPanX),
        y: clamp(nextY, -metrics.maxPanY, metrics.maxPanY),
      };
    },
    [getDisplayMetrics]
  );

  // Keep pan clamped whenever viewport or zoom updates
  useEffect(() => {
    setPan((prev) => {
      const clampedX = clamp(prev.x, -maxPanX, maxPanX);
      const clampedY = clamp(prev.y, -maxPanY, maxPanY);
      if (clampedX === prev.x && clampedY === prev.y) return prev;
      return { x: clampedX, y: clampedY };
    });
  }, [maxPanX, maxPanY]);

  const applyZoom = useCallback(
    (rawZoom: number) => {
      const nextZoom = clamp(Number(rawZoom.toFixed(3)), 1, 3);
      if (nextZoom === zoom) return;
      const scaleRatio = nextZoom / zoom;
      setZoom(nextZoom);
      setPan((prevPan) =>
        clampPanForZoom(prevPan.x * scaleRatio, prevPan.y * scaleRatio, nextZoom)
      );
    },
    [clampPanForZoom, zoom]
  );

  // Keyboard shortcuts: Escape to close, arrows to nudge, +/- to zoom
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x - 10, prev.y, zoom));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x + 10, prev.y, zoom));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x, prev.y - 10, zoom));
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setPan((prev) => clampPanForZoom(prev.x, prev.y + 10, zoom));
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        applyZoom(zoom + 0.15);
      } else if (event.key === '-') {
        event.preventDefault();
        applyZoom(zoom - 0.15);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyZoom, clampPanForZoom, onCancel, zoom]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    setIsInteracting(true);

    if (pointersRef.current.size === 1) {
      pinchOriginRef.current = null;
      dragOriginRef.current = {
        pointerX: event.clientX,
        pointerY: event.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      };
    } else if (pointersRef.current.size === 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      dragOriginRef.current = null;
      pinchOriginRef.current = {
        startDist: Math.max(1, distanceBetween(p1, p2)),
        startZoom: zoom,
        startPanX: pan.x,
        startPanY: pan.y,
        startMidX: (p1.x + p2.x) / 2,
        startMidY: (p1.y + p2.y) / 2,
      };
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size >= 2 && pinchOriginRef.current) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = distanceBetween(p1, p2);
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const origin = pinchOriginRef.current;

      const nextZoom = clamp(
        Number((origin.startZoom * (dist / origin.startDist)).toFixed(3)),
        1,
        3
      );
      const zoomRatio = nextZoom / origin.startZoom;
      const nextPanX = origin.startPanX * zoomRatio + (midX - origin.startMidX);
      const nextPanY = origin.startPanY * zoomRatio + (midY - origin.startMidY);

      setZoom(nextZoom);
      setPan(clampPanForZoom(nextPanX, nextPanY, nextZoom));
      return;
    }

    if (pointersRef.current.size === 1 && dragOriginRef.current) {
      const dx = event.clientX - dragOriginRef.current.pointerX;
      const dy = event.clientY - dragOriginRef.current.pointerY;
      setPan(
        clampPanForZoom(
          dragOriginRef.current.startPanX + dx,
          dragOriginRef.current.startPanY + dy,
          zoom
        )
      );
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);

    if (pointersRef.current.size === 1) {
      // Smoothly hand off from pinch back to 1-finger drag with zero jump
      const [remaining] = Array.from(pointersRef.current.values());
      pinchOriginRef.current = null;
      dragOriginRef.current = {
        pointerX: remaining.x,
        pointerY: remaining.y,
        startPanX: pan.x,
        startPanY: pan.y,
      };
    } else if (pointersRef.current.size === 0) {
      pinchOriginRef.current = null;
      dragOriginRef.current = null;
      setIsInteracting(false);
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = -event.deltaY * 0.0015;
    applyZoom(zoom + delta);
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Compute effective source pixel area covered by the current crop frame
  const effectiveSource = useMemo(() => {
    if (!naturalSize || viewportSize.width <= 0 || coverScale <= 0) return null;
    const w = Math.round(viewportSize.width / (coverScale * zoom));
    const h = Math.round(viewportSize.height / (coverScale * zoom));
    const lowSharpness =
      (minWidth ? w < minWidth : w < Math.round(outputWidth * 0.5)) ||
      (minHeight ? h < minHeight : h < Math.round(outputHeight * 0.5));
    return { width: w, height: h, lowSharpness };
  }, [
    coverScale,
    minHeight,
    minWidth,
    naturalSize,
    outputHeight,
    outputWidth,
    viewportSize.height,
    viewportSize.width,
    zoom,
  ]);

  const save = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const image = new Image();
      if (!src.startsWith('data:')) {
        image.crossOrigin = 'anonymous';
      }
      image.src = src;
      await new Promise<void>((resolve, reject) => {
        if (image.complete && image.naturalWidth > 0) {
          resolve();
          return;
        }
        image.onload = () => resolve();
        image.onerror = () =>
          reject(
            new Error(
              isId ? 'Gagal menguraikan gambar untuk dipotong.' : 'Could not decode image for cropping.'
            )
          );
      });

      const imgW = image.naturalWidth || image.width;
      const imgH = image.naturalHeight || image.height;
      const targetW = outputWidth;
      const targetH = outputHeight;

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const context = canvas.getContext('2d');
      if (!context) return;

      const rect = previewRef.current?.getBoundingClientRect();
      const vpW = rect?.width || viewportSize.width || targetW;
      const vpH = rect?.height || viewportSize.height || targetH;
      const activeCoverScale = Math.max(vpW / imgW, vpH / imgH);
      const previewDrawW = imgW * activeCoverScale * zoom;
      const previewDrawH = imgH * activeCoverScale * zoom;

      const exportRatio = targetW / vpW;
      const drawW = previewDrawW * exportRatio;
      const drawH = previewDrawH * exportRatio;
      const clampedPanX = clamp(
        pan.x,
        -Math.max(0, (previewDrawW - vpW) / 2),
        Math.max(0, (previewDrawW - vpW) / 2)
      );
      const clampedPanY = clamp(
        pan.y,
        -Math.max(0, (previewDrawH - vpH) / 2),
        Math.max(0, (previewDrawH - vpH) / 2)
      );
      const dx = (targetW - drawW) / 2 + clampedPanX * exportRatio;
      const dy = (targetH - drawH) / 2 + clampedPanY * exportRatio;

      context.fillStyle = '#161513';
      context.fillRect(0, 0, targetW, targetH);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, dx, dy, drawW, drawH);

      onSave(canvas.toDataURL('image/jpeg', 0.9));
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : isId ? 'Gagal memotong gambar.' : 'Could not crop image.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const ready = viewportSize.width > 0 && naturalSize !== null && displayW > 0 && displayH > 0;
  const translateX = (viewportSize.width - displayW) / 2 + pan.x;
  const translateY = (viewportSize.height - displayH) / 2 + pan.y;

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-[180] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/75 p-4 backdrop-blur-sm sm:p-6"
        data-lenis-prevent
        onClick={(event) => {
          if (event.target === event.currentTarget && !isSaving) onCancel();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                {isId
                  ? 'Seret untuk memposisikan · Cubit atau gulir untuk memperbesar · Sama persis di seluler & desktop'
                  : 'Drag to position · Pinch or scroll to zoom · Matches mobile & desktop exactly'}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-50"
              aria-label={isId ? 'Batal potong gambar' : 'Cancel crop'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain p-5">
            {/* Resolution & Aspect Info Strip */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
                {naturalSize && (
                  <span>
                    {isId ? 'Sumber:' : 'Source:'}{' '}
                    <strong className="text-[var(--text-primary)]">{naturalSize.width}×{naturalSize.height}</strong>
                  </span>
                )}
                <span>
                  {isId ? 'Hasil:' : 'Output:'}{' '}
                  <strong className="text-[var(--text-primary)]">{outputWidth}×{outputHeight}</strong> ({aspectLabel})
                </span>
              </div>
              {effectiveSource?.lowSharpness ? (
                <span className="inline-flex items-center gap-1 font-medium text-[var(--sf-gold)]">
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {isId ? 'Diperbesar melewati piksel asli' : 'Zoomed past native pixels'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-[var(--sf-emerald-soft)]">
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {isId ? 'Potongan tajam' : 'Sharp crop'}
                </span>
              )}
            </div>

            {/* Aspect-Locked Interactive Crop Stage */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[#11100e] p-3 sm:p-4">
              <div
                ref={previewRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheel}
                className={`relative mx-auto w-full cursor-grab touch-none overflow-hidden rounded-xl bg-[#161513] select-none active:cursor-grabbing ${
                  isSquare ? 'max-w-[300px]' : 'max-w-full'
                }`}
                style={{ aspectRatio: `${aspect}` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={src}
                  alt=""
                  draggable={false}
                  onLoad={(event) => {
                    const img = event.currentTarget;
                    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                      setNaturalSize({
                        width: img.naturalWidth,
                        height: img.naturalHeight,
                      });
                    }
                  }}
                  style={
                    ready
                      ? {
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: `${displayW}px`,
                          height: `${displayH}px`,
                          maxWidth: 'none',
                          maxHeight: 'none',
                          transform: `translate3d(${translateX}px, ${translateY}px, 0)`,
                          willChange: 'transform',
                        }
                      : {
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }
                  }
                  className="pointer-events-none select-none"
                />

                {/* Rule-of-thirds + safe center guide */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 transition-opacity duration-150 ${
                    isInteracting ? 'opacity-80' : 'opacity-30'
                  }`}
                >
                  <div className="absolute inset-y-0 left-1/3 w-px bg-white/45" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-white/45" />
                  <div className="absolute inset-x-0 top-1/3 h-px bg-white/45" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-white/45" />
                  {!isSquare && (
                    <div className="absolute inset-y-3 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-white/40" />
                  )}
                </div>

                {/* Rounded avatar safe-area preview ring for 1:1 profile photos */}
                {isSquare && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 rounded-2xl border border-dashed border-white/55"
                  />
                )}

                {/* Crisp corner brackets so crop edges are unmistakable */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <span className="absolute left-2 top-2 h-3.5 w-3.5 border-l-2 border-t-2 border-white/90" />
                  <span className="absolute right-2 top-2 h-3.5 w-3.5 border-r-2 border-t-2 border-white/90" />
                  <span className="absolute bottom-2 left-2 h-3.5 w-3.5 border-b-2 border-l-2 border-white/90" />
                  <span className="absolute bottom-2 right-2 h-3.5 w-3.5 border-b-2 border-r-2 border-white/90" />
                </div>

                {/* Frame outline */}
                <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/30" />

                {/* Quiet drag cue badge when untouched */}
                {!isInteracting && zoom === 1 && pan.x === 0 && pan.y === 0 && (
                  <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                    <Move className="h-3 w-3" aria-hidden="true" />
                    <span>{isId ? 'Seret untuk membingkai' : 'Drag to frame'}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Zoom & Reset Controls */}
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.15)}
                disabled={zoom <= 1}
                aria-label={isId ? 'Perkecil' : 'Zoom out'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={(event) => applyZoom(Number(event.target.value))}
                className="sf-input-plain accent-[var(--sf-action)] h-1.5 w-full cursor-pointer"
                aria-label={isId ? 'Perbesar atau perkecil gambar' : 'Zoom image'}
              />
              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.15)}
                disabled={zoom >= 3}
                aria-label={isId ? 'Perbesar' : 'Zoom in'}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <span className="w-11 text-right font-mono text-xs tabular-nums text-[var(--text-muted)]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleReset}
                disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                title={isId ? 'Atur ulang potongan' : 'Reset crop'}
              >
                <RotateCcw className="h-3 w-3" />
                {isId ? 'Atur ulang' : 'Reset'}
              </button>
            </div>

            {saveError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400"
              >
                {saveError}
              </p>
            )}

            {/* Footer Actions */}
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <span className="hidden text-[11px] text-[var(--text-muted)] sm:inline">
                {isId
                  ? 'Gunakan tombol panah untuk menggeser · Esc untuk batal'
                  : 'Use arrow keys to nudge · Esc to cancel'}
              </span>
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isSaving}
                  className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
                >
                  {isId ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={isSaving}
                  className="sf-btn-primary h-9 rounded-lg px-4 text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {isSaving
                    ? isId
                      ? 'Menyimpan...'
                      : 'Saving...'
                    : isId
                      ? 'Terapkan potongan'
                      : 'Apply crop'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
