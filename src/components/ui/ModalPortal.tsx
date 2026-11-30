'use client';

import type React from 'react';
import { createPortal } from 'react-dom';

/**
 * Renders overlays and dialogs directly under document.body so ancestor
 * transforms, filters, or overflow clips can never trap position: fixed.
 */
export function ModalPortal({ children }: { children: React.ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}
