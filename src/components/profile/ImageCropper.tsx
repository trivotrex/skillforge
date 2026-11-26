'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';

interface ImageCropperProps {
  src: string;
  aspect: number;
  title: string;
  outputWidth?: number;
  onCancel: () => void;
  onSave: (dataUrl: string) => void;
}

interface Size {
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ImageCropper({
  src,
  aspect,
  title,
  outputWidth = 1280,
  onCancel,
  onSave,
}: ImageCropperProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{
    pointerX: number;
    pointerY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const [viewportSize, setViewportSize] = useState<Size>({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState<Size | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Lock body scroll while cropper modal is open
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Reliably resolve natural image dimensions for data URLs, cached images, and remote URLs
  useEffect(() => {
    let active = true;
    setZoom(1);
    setPan({ x: 0, y: 0 });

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

  // Track exact pixel dimensions of the crop viewport for 1:1 WYSIWYG export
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
        return { displayW: 0, displayH: 0, maxPanX: 0, maxPanY: 0 };
      }

      const natW = naturalSize?.width || vpW;
      const natH = naturalSize?.height || vpH;

      // Fit image so it completely covers the crop frame at zoom = 1
      const coverScale = Math.max(vpW / natW, vpH / natH);
      const displayW = natW * coverScale * targetZoom;
      const displayH = natH * coverScale * targetZoom;
      const maxPanX = Math.max(0, (displayW - vpW) / 2);
      const maxPanY = Math.max(0, (displayH - vpH) / 2);

      return { displayW, displayH, maxPanX, maxPanY };
    },
    [naturalSize, viewportSize.height, viewportSize.width]
  );

  const { displayW, displayH, maxPanX, maxPanY } = getDisplayMetrics(zoom);

  const clampPanForZoom = useCallback(
    (nextX: number, nextY: number, targetZoom: number) => {
      const metrics = getDisplayMetrics(targetZoom);
      return {
        x: clamp(nextX, -metrics.maxPanX, metrics.maxPanX),
        y: clamp(nextY, -metrics.maxPanY, metrics.maxPanY),
      };
    },
    [getDisplayMetrics]
  );

  // Keep pan within valid image edges whenever viewport or zoom changes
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

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = event.clientX - dragRef.current.pointerX;
    const dy = event.clientY - dragRef.current.pointerY;
    setPan(clampPanForZoom(dragRef.current.startPanX + dx, dragRef.current.startPanY + dy, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setIsDragging(false);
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

  const save = async () => {
    setIsSaving(true);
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
        image.onerror = () => reject(new Error('Could not decode image for cropping.'));
      });

      const imgW = image.naturalWidth || image.width;
      const imgH = image.naturalHeight || image.height;
      const targetW = outputWidth;
      const targetH = Math.round(outputWidth / aspect);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const context = canvas.getContext('2d');
      if (!context) return;

      // Exact 1:1 mapping from the preview viewport to the output canvas
      const rect = previewRef.current?.getBoundingClientRect();
      const vpW = rect?.width || viewportSize.width || targetW;
      const vpH = rect?.height || viewportSize.height || targetH;
      const coverScale = Math.max(vpW / imgW, vpH / imgH);
      const previewDrawW = imgW * coverScale * zoom;
      const previewDrawH = imgH * coverScale * zoom;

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

      onSave(canvas.toDataURL('image/jpeg', 0.88));
    } finally {
      setIsSaving(false);
    }
  };

  const imgLeft = (viewportSize.width - displayW) / 2 + pan.x;
  const imgTop = (viewportSize.height - displayH) / 2 + pan.y;
  const isSquare = Math.abs(aspect - 1) < 0.05;

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      data-lenis-prevent
    >
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-sf-border bg-sf-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-sf-border px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-sf-foreground">{title}</h3>
            <p className="mt-0.5 text-xs text-sf-muted">
              Drag to frame and zoom to adjust
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sf-border bg-sf-inset text-sf-muted transition-colors hover:text-sf-foreground"
            aria-label="Cancel crop"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain p-5">
          <div
            ref={previewRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className={`relative mx-auto w-full cursor-grab touch-none overflow-hidden rounded-xl border border-sf-border bg-sf-inset select-none active:cursor-grabbing ${
              isSquare ? 'max-w-[340px]' : 'max-w-xl'
            }`}
            style={{ aspectRatio: aspect, maxHeight: '52dvh' }}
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
                viewportSize.width > 0 && displayW > 0 && displayH > 0
                  ? {
                      position: 'absolute',
                      left: `${imgLeft}px`,
                      top: `${imgTop}px`,
                      width: `${displayW}px`,
                      height: `${displayH}px`,
                      maxWidth: 'none',
                      maxHeight: 'none',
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

            {/* Subtle rule-of-thirds crop guide */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 transition-opacity duration-150 ${
                isDragging ? 'opacity-70' : 'opacity-25'
              }`}
            >
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
            </div>

            {/* Frame outline */}
            <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25" />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => applyZoom(zoom - 0.15)}
              aria-label="Zoom out"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sf-border bg-sf-inset text-sf-muted transition-colors hover:text-sf-foreground cursor-pointer"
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
              aria-label="Zoom image"
            />
            <button
              type="button"
              onClick={() => applyZoom(zoom + 0.15)}
              aria-label="Zoom in"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sf-border bg-sf-inset text-sf-muted transition-colors hover:text-sf-foreground cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-right font-mono text-xs tabular-nums text-sf-muted">
              {Math.round(zoom * 100)}%
            </span>
            {(zoom > 1 || pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-sf-border bg-sf-inset px-2 text-[11px] font-medium text-sf-muted transition-colors hover:text-sf-foreground cursor-pointer"
                title="Reset crop"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="h-9 rounded-lg border border-sf-border bg-sf-inset px-4 text-xs font-medium text-sf-muted transition-colors hover:text-sf-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={isSaving}
              className="sf-button-primary h-9 rounded-lg px-4 text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Use photo'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
