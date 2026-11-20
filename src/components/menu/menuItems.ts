import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Bookmark,
  Building2,
  Compass,
  CreditCard,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  Settings,
  Users,
} from 'lucide-react';

export type ExploreGroup = 'Discover' | 'Build' | 'Support';

export interface ExploreMenuItem {
  id: string;
  group: ExploreGroup;
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  signedInOnly?: boolean;
}

export const EXPLORE_GROUPS: ExploreGroup[] = ['Discover', 'Build', 'Support'];

export const EXPLORE_MENU: ExploreMenuItem[] = [
  {
    id: 'opportunities',
    group: 'Discover',
    label: 'Opportunities board',
    description: 'Browse open roles by skill, track, and campus.',
    href: '/opportunities',
    icon: Compass,
  },
  {
    id: 'talent',
    group: 'Discover',
    label: 'Talent directory',
    description: 'Find verified student builders ready to join a squad.',
    href: '/talent',
    icon: Users,
  },
  {
    id: 'featured',
    group: 'Discover',
    label: 'Featured roles',
    description: 'Priority and fresh openings hiring this week.',
    href: '/#featured-roles',
    icon: Bookmark,
  },
  {
    id: 'how-it-works',
    group: 'Discover',
    label: 'How matching works',
    description: 'Verification, skill overlap, and shortlist chat.',
    href: '/#how-it-works',
    icon: BookOpen,
  },
  {
    id: 'post-project',
    group: 'Build',
    label: 'Post a project',
    description: 'Publish open roles and review matched pitches.',
    href: '/projects/create',
    icon: PlusCircle,
  },
  {
    id: 'dashboard',
    group: 'Build',
    label: 'Dashboard',
    description: 'Track incoming applicants, pitches, and invites.',
    href: '/dashboard',
    icon: LayoutDashboard,
    signedInOnly: true,
  },
  {
    id: 'messages',
    group: 'Build',
    label: 'Messages',
    description: 'Coordinate in private shortlist threads.',
    href: '/messages',
    icon: MessageSquare,
    signedInOnly: true,
  },
  {
    id: 'settings',
    group: 'Build',
    label: 'Settings',
    description: 'Manage profile media, notifications, and plan.',
    href: '/settings',
    icon: Settings,
    signedInOnly: true,
  },
  {
    id: 'pricing',
    group: 'Support',
    label: 'Pricing & plans',
    description: 'Free to browse, Plus Rp 15.000, Pro Rp 25.000.',
    href: '/pricing',
    icon: CreditCard,
  },
  {
    id: 'about',
    group: 'Support',
    label: 'About SkillForge',
    description: 'Verified Indonesian campus network overview.',
    href: '/about',
    icon: Building2,
  },
  {
    id: 'help',
    group: 'Support',
    label: 'Help & FAQ',
    description: 'Domain verification, matching, and privacy answers.',
    href: '/help',
    icon: HelpCircle,
  },
];
