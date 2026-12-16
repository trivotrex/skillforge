'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import NextImage from 'next/image';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import {
  AlertTriangle,
  Check,
  FlipHorizontal2,
  FlipVertical2,
  Maximize2,
  Minimize2,
  Minus,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { useLanguage } from '@/context/LanguageContext';

const MIN_SCALE = 0.25;
const MAX_SCALE = 4;

interface GradientBackdrop {
  from: string;
  to: string;
}

const DEFAULT_GRADIENT: GradientBackdrop = {
  from: '#1e1c19',
  to: '#2b2824',
};

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Samples two harmonious edge/region colors from the uploaded image so zooming out
 * past the image bounds reveals a cohesive gradient derived from the artwork itself.
 */
function extractImageGradient(image: HTMLImageElement): GradientBackdrop {
  try {
    const sampleSize = 32;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return DEFAULT_GRADIENT;

    ctx.drawImage(image, 0, 0, sampleSize, sampleSize);
    const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

    let rA = 0;
    let gA = 0;
    let bA = 0;
    let countA = 0;

    let rB = 0;
    let gB = 0;
    let bB = 0;
    let countB = 0;

    for (let y = 0; y < sampleSize; y += 1) {
      for (let x = 0; x < sampleSize; x += 1) {
        const isEdge = x < 5 || x >= sampleSize - 5 || y < 5 || y >= sampleSize - 5;
        if (!isEdge) continue;
        const idx = (y * sampleSize + x) * 4;
        const alpha = data[idx + 3];
        if (alpha < 128) continue;

        if (x + y < sampleSize) {
          rA += data[idx];
          gA += data[idx + 1];
          bA += data[idx + 2];
          countA += 1;
        } else {
          rB += data[idx];
          gB += data[idx + 1];
          bB += data[idx + 2];
          countB += 1;
        }
      }
    }

    if (countA === 0 && countB === 0) return DEFAULT_GRADIENT;
    const fromR = countA > 0 ? rA / countA : rB / countB;
    const fromG = countA > 0 ? gA / countA : gB / countB;
    const fromB = countA > 0 ? bA / countA : bB / countB;
    const toR = countB > 0 ? rB / countB : fromR * 0.82;
    const toG = countB > 0 ? gB / countB : fromG * 0.82;
    const toB = countB > 0 ? bB / countB : fromB * 0.82;

    // Add gentle tonal separation if both halves sampled almost identical solid colors
    const diff = Math.abs(fromR - toR) + Math.abs(fromG - toG) + Math.abs(fromB - toB);
    if (diff < 24) {
      const avgLum = (fromR * 0.299 + fromG * 0.587 + fromB * 0.114) / 255;
      const shift = avgLum > 0.55 ? -24 : 24;
      return {
        from: rgbToHex(fromR, fromG, fromB),
        to: rgbToHex(toR + shift, toG + shift, toB + shift),
      };
    }

    return {
      from: rgbToHex(fromR, fromG, fromB),
      to: rgbToHex(toR, toG, toB),
    };
  } catch {
    return DEFAULT_GRADIENT;
  }
}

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
  const cropperDialogRef = useFocusTrap<HTMLDivElement>(true, onCancel);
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
  const [bgGradient, setBgGradient] = useState<GradientBackdrop>(DEFAULT_GRADIENT);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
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
    setRotation(0);
    setFlipX(false);
    setFlipY(false);
    setPan({ x: 0, y: 0 });
    setSaveError(null);

    const existing = imgRef.current;
    if (existing && existing.complete && existing.naturalWidth > 0 && existing.naturalHeight > 0) {
      setNaturalSize({ width: existing.naturalWidth, height: existing.naturalHeight });
      setBgGradient(extractImageGradient(existing));
      return () => {
        active = false;
      };
    }

    const loader = new Image();
    if (!src.startsWith('data:')) {
      loader.crossOrigin = 'anonymous';
    }
    loader.onload = () => {
      if (!active) return;
      const w = loader.naturalWidth || loader.width;
      const h = loader.naturalHeight || loader.height;
      if (w > 0 && h > 0) {
        setNaturalSize({ width: w, height: h });
        setBgGradient(extractImageGradient(loader));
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
        return { displayW: 0, displayH: 0, maxPanX: 0, maxPanY: 0, coverScale: 1, containZoom: 1 };
      }

      const natW = naturalSize?.width || vpW;
      const natH = naturalSize?.height || vpH;

      const coverScale = Math.max(vpW / natW, vpH / natH);
      const containScale = Math.min(vpW / natW, vpH / natH);
      const containZoom = coverScale > 0 ? clamp(containScale / coverScale, MIN_SCALE, 1) : 1;
      const displayW = natW * coverScale * targetZoom;
      const displayH = natH * coverScale * targetZoom;
      const maxPanX = Math.max(vpW * 0.45, Math.abs(displayW - vpW) / 2);
      const maxPanY = Math.max(vpH * 0.45, Math.abs(displayH - vpH) / 2);

      return { displayW, displayH, maxPanX, maxPanY, coverScale, containZoom };
    },
    [naturalSize, viewportSize.height, viewportSize.width]
  );

  const { displayW, displayH, maxPanX, maxPanY, coverScale, containZoom } = getDisplayMetrics(zoom);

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
      const nextZoom = clamp(Number(rawZoom.toFixed(3)), MIN_SCALE, MAX_SCALE);
      if (nextZoom === zoom) return;
      const scaleRatio = nextZoom / zoom;
      setZoom(nextZoom);
      setPan((prevPan) =>
        clampPanForZoom(prevPan.x * scaleRatio, prevPan.y * scaleRatio, nextZoom)
      );
    },
    [clampPanForZoom, zoom]
  );

  const rotateBy = useCallback((deltaDeg: number) => {
    setRotation((prev) => {
      let next = prev + deltaDeg;
      while (next > 180) next -= 360;
      while (next < -180) next += 360;
      return next;
    });
  }, []);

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
        MIN_SCALE,
        MAX_SCALE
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
    setRotation(0);
    setFlipX(false);
    setFlipY(false);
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
      const maxExportPanX = Math.max(vpW * 0.45, Math.abs(previewDrawW - vpW) / 2);
      const maxExportPanY = Math.max(vpH * 0.45, Math.abs(previewDrawH - vpH) / 2);
      const clampedPanX = clamp(pan.x, -maxExportPanX, maxExportPanX);
      const clampedPanY = clamp(pan.y, -maxExportPanY, maxExportPanY);
      const cx = targetW / 2 + clampedPanX * exportRatio;
      const cy = targetH / 2 + clampedPanY * exportRatio;

      const exportGradient = context.createLinearGradient(0, 0, targetW, targetH);
      exportGradient.addColorStop(0, bgGradient.from);
      exportGradient.addColorStop(1, bgGradient.to);
      context.fillStyle = exportGradient;
      context.fillRect(0, 0, targetW, targetH);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.save();
      context.translate(cx, cy);
      if (rotation !== 0) {
        context.rotate((rotation * Math.PI) / 180);
      }
      if (flipX || flipY) {
        context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      }
      context.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
      context.restore();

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
        className="fixed inset-0 z-[180] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/62 p-4 backdrop-blur-sm sm:p-6"
        data-lenis-prevent
        onClick={(event) => {
          if (event.target === event.currentTarget && !isSaving) onCancel();
        }}
      >
        <div
          ref={cropperDialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
              aria-label={isId ? 'Batal edit gambar' : 'Cancel image edit'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain p-5">
            {/* Resolution & Aspect Info Strip */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--text-secondary)]">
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
                className={`relative mx-auto w-full cursor-grab touch-none overflow-hidden rounded-xl select-none active:cursor-grabbing ${
                  isSquare ? 'max-w-[300px]' : 'max-w-full'
                }`}
                style={{
                  aspectRatio: `${aspect}`,
                  background: `linear-gradient(135deg, ${bgGradient.from}, ${bgGradient.to})`,
                }}
              >
                <NextImage
                  ref={imgRef}
                  src={src}
                  alt=""
                  width={1200}
                  height={1200}
                  unoptimized
                  draggable={false}
                  onLoad={(event) => {
                    const img = event.currentTarget;
                    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                      setNaturalSize({
                        width: img.naturalWidth,
                        height: img.naturalHeight,
                      });
                      setBgGradient(extractImageGradient(img));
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
                          transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotation}deg) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
                          transformOrigin: 'center center',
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
                  <div className="absolute inset-y-0 left-1/3 w-px bg-[var(--sf-foreground)]/45" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-[var(--sf-foreground)]/45" />
                  <div className="absolute inset-x-0 top-1/3 h-px bg-[var(--sf-foreground)]/45" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-[var(--sf-foreground)]/45" />
                  {!isSquare && (
                    <div className="absolute inset-y-3 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-[var(--sf-border)]/40" />
                  )}
                </div>

                {/* Rounded avatar safe-area preview ring for 1:1 profile photos */}
                {isSquare && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-2 rounded-2xl border border-dashed border-[var(--sf-border)]/55"
                  />
                )}

                {/* Crisp corner brackets so crop edges are unmistakable */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <span className="absolute left-2 top-2 h-3.5 w-3.5 border-l-2 border-t-2 border-[var(--sf-border)]/90" />
                  <span className="absolute right-2 top-2 h-3.5 w-3.5 border-r-2 border-t-2 border-[var(--sf-border)]/90" />
                  <span className="absolute bottom-2 left-2 h-3.5 w-3.5 border-b-2 border-l-2 border-[var(--sf-border)]/90" />
                  <span className="absolute bottom-2 right-2 h-3.5 w-3.5 border-b-2 border-r-2 border-[var(--sf-border)]/90" />
                </div>

                {/* Frame outline */}
                <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/30" />

                {/* Quiet drag cue badge when untouched */}
                {!isInteracting && zoom === 1 && rotation === 0 && !flipX && !flipY && pan.x === 0 && pan.y === 0 && (
                  <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-[var(--sf-foreground)] backdrop-blur-xs">
                    <Move className="h-3 w-3" aria-hidden="true" />
                    <span>{isId ? 'Seret untuk memposisikan' : 'Drag to position'}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Image Transform Controls: Size, Rotation & Flip */}
            <div className="mt-4 space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
              {/* Size (Scale) Row */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-16 shrink-0 text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Ukuran' : 'Size'}
                </span>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.1)}
                  disabled={zoom <= MIN_SCALE}
                  aria-label={isId ? 'Perkecil ukuran gambar' : 'Decrease image size'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={MIN_SCALE}
                  max={MAX_SCALE}
                  step={0.01}
                  value={zoom}
                  onChange={(event) => applyZoom(Number(event.target.value))}
                  className="sf-input-plain accent-[var(--sf-action)] h-1.5 min-w-[110px] flex-1 cursor-pointer"
                  aria-label={isId ? 'Ukuran gambar' : 'Image size'}
                />
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.1)}
                  disabled={zoom >= MAX_SCALE}
                  aria-label={isId ? 'Perbesar ukuran gambar' : 'Increase image size'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <div className="inline-flex h-8 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-xs tabular-nums">
                  <input
                    type="number"
                    min={Math.round(MIN_SCALE * 100)}
                    max={Math.round(MAX_SCALE * 100)}
                    value={Math.round(zoom * 100)}
                    onChange={(event) => {
                      const pct = Number(event.target.value);
                      if (!Number.isNaN(pct)) applyZoom(pct / 100);
                    }}
                    aria-label={isId ? 'Persentase ukuran' : 'Size percentage'}
                    className="w-10 bg-transparent text-right text-[var(--text-primary)] focus:outline-none"
                  />
                  <span className="text-[var(--text-muted)]">%</span>
                </div>
              </div>

              {/* Rotation Row */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-16 shrink-0 text-xs font-medium text-[var(--text-secondary)]">
                  {isId ? 'Rotasi' : 'Rotate'}
                </span>
                <button
                  type="button"
                  onClick={() => rotateBy(-90)}
                  aria-label={isId ? 'Putar 90° kiri' : 'Rotate 90° left'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rotation}
                  onChange={(event) => setRotation(Number(event.target.value))}
                  className="sf-input-plain accent-[var(--sf-action)] h-1.5 min-w-[110px] flex-1 cursor-pointer"
                  aria-label={isId ? 'Sudut rotasi gambar' : 'Image rotation angle'}
                />
                <button
                  type="button"
                  onClick={() => rotateBy(90)}
                  aria-label={isId ? 'Putar 90° kanan' : 'Rotate 90° right'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <div className="inline-flex h-8 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-xs tabular-nums">
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={rotation}
                    onChange={(event) => {
                      const deg = Number(event.target.value);
                      if (!Number.isNaN(deg)) setRotation(clamp(Math.round(deg), -180, 180));
                    }}
                    aria-label={isId ? 'Derajat rotasi' : 'Rotation degrees'}
                    className="w-10 bg-transparent text-right text-[var(--text-primary)] focus:outline-none"
                  />
                  <span className="text-[var(--text-muted)]">°</span>
                </div>
              </div>

              {/* Quick Framing & Flip Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {containZoom < 0.99 && (
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(containZoom);
                        setPan({ x: 0, y: 0 });
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Minimize2 className="h-3 w-3" />
                      {isId ? 'Muat' : 'Fit'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setZoom(1);
                      setPan({ x: 0, y: 0 });
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Maximize2 className="h-3 w-3" />
                    {isId ? 'Isi' : 'Fill'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={flipX}
                    onClick={() => setFlipX((prev) => !prev)}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      flipX
                        ? 'border-[var(--sf-action)] bg-[var(--sf-action-subtle)] text-[var(--sf-action)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <FlipHorizontal2 className="h-3 w-3" />
                    {isId ? 'Balik H' : 'Flip H'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={flipY}
                    onClick={() => setFlipY((prev) => !prev)}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      flipY
                        ? 'border-[var(--sf-action)] bg-[var(--sf-action-subtle)] text-[var(--sf-action)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <FlipVertical2 className="h-3 w-3" />
                    {isId ? 'Balik V' : 'Flip V'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={zoom === 1 && rotation === 0 && !flipX && !flipY && pan.x === 0 && pan.y === 0}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  {isId ? 'Reset' : 'Reset'}
                </button>
              </div>
            </div>

            {saveError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-[var(--sf-maroon)]"
              >
                {saveError}
              </p>
            )}

            {/* Footer Actions */}
            <div className="mt-4 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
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
                    ? 'Simpan'
                    : 'Apply'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
