import type { ComponentType, ReactElement, ReactNode } from 'react';

export interface BranchedMenuItem {
  label: string;
  value?: string;
  icon?: ReactNode | ComponentType<{ className?: string; strokeWidth?: number }>;
  children?: BranchedMenuItem[];
}

export interface BranchedMenuProps {
  items?: BranchedMenuItem[];
  defaultOpen?: number | number[];
  defaultActive?: string;
  activeValue?: string;
  onSelect?: (value: string, item: BranchedMenuItem) => void;
  onHover?: (value: string, item: BranchedMenuItem) => void;
  onToggle?: (index: number, open: boolean) => void;
  color?: string;
  accentColor?: string;
  lineColor?: string;
  width?: number;
  rowHeight?: number;
  indent?: number;
  trunk?: number;
  radius?: number;
  lineWidth?: number;
  fontSize?: number;
  drawDuration?: number;
  foldDuration?: number;
  className?: string;
}

export default function BranchedMenu(props: BranchedMenuProps): ReactElement;
