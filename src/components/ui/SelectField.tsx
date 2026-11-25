'use client';

import React, { useMemo, useState } from 'react';
import {
  CustomSelect,
  type SelectOption,
  type SelectOptionGroup,
} from '@/components/ui/CustomSelect';

interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  size?: 'sm' | 'md';
  containerClassName?: string;
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join('');
  }
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    return extractNodeText(props.children);
  }
  return '';
}

function parseSelectChildren(children: React.ReactNode): {
  options: SelectOption[];
  groups: SelectOptionGroup[];
  firstValue: string;
} {
  const options: SelectOption[] = [];
  const groups: SelectOptionGroup[] = [];
  let firstValue = '';
  let hasFirst = false;

  const toOption = (element: React.ReactElement): SelectOption => {
    const props = element.props as {
      value?: string | number;
      disabled?: boolean;
      children?: React.ReactNode;
    };
    const label = extractNodeText(props.children);
    const val = props.value !== undefined ? String(props.value) : label;
    if (!hasFirst) {
      firstValue = val;
      hasFirst = true;
    }
    return {
      value: val,
      label,
      disabled: Boolean(props.disabled),
    };
  };

  const walk = (nodes: React.ReactNode) => {
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return;

      if (child.type === 'option') {
        options.push(toOption(child));
        return;
      }

      if (child.type === 'optgroup') {
        const props = child.props as {
          label?: string;
          children?: React.ReactNode;
        };
        const groupOptions: SelectOption[] = [];
        React.Children.forEach(props.children, (groupChild) => {
          if (React.isValidElement(groupChild) && groupChild.type === 'option') {
            groupOptions.push(toOption(groupChild));
          }
        });
        if (groupOptions.length > 0) {
          groups.push({
            label: props.label ?? '',
            options: groupOptions,
          });
        }
        return;
      }

      const props = child.props as { children?: React.ReactNode };
      if (props?.children) {
        walk(props.children);
      }
    });
  };

  walk(children);
  return { options, groups, firstValue };
}

/**
 * Compatibility adapter that parses declarative option/optgroup children and
 * delegates rendering to the custom portal-based CustomSelect control.
 */
export function SelectField({
  size = 'sm',
  containerClassName = '',
  className = '',
  value,
  defaultValue,
  onChange,
  disabled,
  id,
  'aria-label': ariaLabel,
  children,
}: SelectFieldProps) {
  const { options, groups, firstValue } = useMemo(
    () => parseSelectChildren(children),
    [children]
  );

  const [internalValue, setInternalValue] = useState<string>(() =>
    defaultValue !== undefined && defaultValue !== null ? String(defaultValue) : firstValue
  );

  const resolvedValue =
    value !== undefined && value !== null ? String(value) : internalValue;

  const handleChange = (nextValue: string) => {
    if (value === undefined) {
      setInternalValue(nextValue);
    }
    if (onChange) {
      const syntheticEvent = {
        target: { value: nextValue },
        currentTarget: { value: nextValue },
      } as React.ChangeEvent<HTMLSelectElement>;
      onChange(syntheticEvent);
    }
  };

  return (
    <CustomSelect
      id={id}
      size={size}
      value={resolvedValue}
      onChange={handleChange}
      options={options.length > 0 ? options : undefined}
      groups={groups.length > 0 ? groups : undefined}
      disabled={disabled}
      ariaLabel={ariaLabel}
      className={`shrink-0 ${containerClassName} ${className}`.trim()}
    />
  );
}
