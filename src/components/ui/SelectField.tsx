'use client';

import React, { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  size?: 'sm' | 'md';
  containerClassName?: string;
}

function resolveSelectedLabel(
  children: React.ReactNode,
  value: SelectFieldProps['value']
): string {
  const options: Array<{ value: string; label: string }> = [];

  const collect = (nodes: React.ReactNode) => {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return;
      if (child.type === 'option') {
        const props = child.props as { value?: string | number; children?: React.ReactNode };
        const text =
          typeof props.children === 'string'
            ? props.children
            : Array.isArray(props.children)
              ? props.children
                  .map((part) => (typeof part === 'string' || typeof part === 'number' ? String(part) : ''))
                  .join('')
              : String(props.children ?? '');
        const optVal = props.value !== undefined ? String(props.value) : text;
        options.push({ value: optVal, label: text });
      } else if ((child.props as { children?: React.ReactNode })?.children) {
        collect((child.props as { children?: React.ReactNode }).children);
      }
    });
  };

  collect(children);
  if (options.length === 0) return '';
  const target = value !== undefined && value !== null ? String(value) : '';
  return options.find((opt) => opt.value === target)?.label ?? options[0].label;
}

/**
 * Accessible native select layered transparently over a clean trigger display
 * so every browser and webview renders a single crisp chevron.
 */
export function SelectField({
  size = 'sm',
  containerClassName = '',
  className = '',
  style,
  value,
  defaultValue,
  children,
  ...rest
}: SelectFieldProps) {
  const heightClass = size === 'md' ? 'h-10' : 'h-9';
  const selectedLabel = useMemo(
    () => resolveSelectedLabel(children, value !== undefined ? value : defaultValue),
    [children, defaultValue, value]
  );

  return (
    <div
      className={`relative inline-flex shrink-0 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] focus-within:border-[var(--sf-action)] focus-within:ring-2 focus-within:ring-[var(--sf-action)]/20 ${heightClass} ${containerClassName}`}
    >
      <span
        aria-hidden="true"
        className={`flex w-full items-center justify-between gap-2 whitespace-nowrap pl-3 pr-2.5 ${className}`}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
      </span>
      <select
        value={value}
        defaultValue={defaultValue}
        className="sf-select-clean absolute inset-0 h-full w-full cursor-pointer opacity-0"
        style={{
          WebkitAppearance: 'none',
          MozAppearance: 'none',
          appearance: 'none',
          backgroundImage: 'none',
          ...style,
        }}
        {...rest}
      >
        {children}
      </select>
    </div>
  );
}
