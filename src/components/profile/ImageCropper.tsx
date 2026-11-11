'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, X } from 'lucide-react';

interface ImageCropperProps {
  src: string;
  aspect: number;
  title: string;
  outputWidth?: number;
  onCancel: () => void;
  onSave: (dataUrl: string) => void;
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
  const dragRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const clampZoom = (value: number) => Math.min(2.6, Math.max(1, value));

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const nextX = dragRef.current.startX + ((event.clientX - dragRef.current.x) / rect.width) * 100;
    const nextY = dragRef.current.startY + ((event.clientY - dragRef.current.y) / rect.height) * 100;
    setOffset({
      x: Math.max(-120, Math.min(120, nextX)),
      y: Math.max(-120, Math.min(120, nextY)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const save = async () => {
    setIsSaving(true);
    try {
      const image = new Image();
      image.src = src;
      await image.decode();
      const targetW = outputWidth;
      const targetH = Math.round(outputWidth / aspect);
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const context = canvas.getContext('2d');
      if (!context) return;

      const baseScale = Math.max(targetW / image.width, targetH / image.height) * zoom;
      const drawW = image.width * baseScale;
      const drawH = image.height * baseScale;
      const dx = (targetW - drawW) / 2 + (offset.x / 100) * drawW;
      const dy = (targetH - drawH) / 2 + (offset.y / 100) * drawH;
      context.drawImage(image, dx, dy, drawW, drawH);
      onSave(canvas.toDataURL('image/jpeg', 0.88));
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-md sm:items-center"
      data-lenis-prevent
    >
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-sf-border bg-sf-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-sf-border px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-sf-foreground">{title}</h3>
            <p className="mt-0.5 text-[11px] text-sf-muted">Drag to reposition, then zoom to fit.</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sf-border bg-sf-inset text-sf-muted transition-colors hover:text-sf-foreground"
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
            className="relative mx-auto w-full max-w-xl cursor-grab touch-none overflow-hidden rounded-2xl border border-sf-border bg-sf-inset active:cursor-grabbing"
            style={{ aspectRatio: aspect, maxHeight: '52dvh' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full select-none object-cover"
              style={{
                transform: `translate(${offset.x}%, ${offset.y}%) scale(${zoom})`,
                transformOrigin: 'center',
              }}
            />
            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/20" />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Minus className="h-3.5 w-3.5 text-sf-muted" />
            <input
              type="range"
              min={1}
              max={2.6}
              step={0.01}
              value={zoom}
              onChange={(event) => setZoom(clampZoom(Number(event.target.value)))}
              className="accent-[var(--sf-action)] h-1.5 w-full cursor-pointer"
              aria-label="Zoom image"
            />
            <Plus className="h-3.5 w-3.5 text-sf-muted" />
            <span className="w-10 text-right font-mono text-[10px] text-sf-muted">
              {Math.round(zoom * 100)}%
            </span>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="h-9 rounded-xl border border-sf-border bg-sf-inset px-4 text-xs font-semibold text-sf-muted transition-colors hover:text-sf-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={isSaving}
              className="sf-button-primary h-9 rounded-xl px-4 text-xs font-bold text-[#1b1208] disabled:opacity-60"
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
