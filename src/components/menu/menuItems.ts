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
  labelId: string;
  description: string;
  descriptionId: string;
  href: string;
  icon: LucideIcon;
  signedInOnly?: boolean;
}

export const EXPLORE_GROUPS: ExploreGroup[] = ['Discover', 'Build', 'Support'];

export const EXPLORE_GROUP_LABELS_ID: Record<ExploreGroup, string> = {
  Discover: 'Jelajahi',
  Build: 'Bangun',
  Support: 'Dukungan',
};

export const EXPLORE_MENU: ExploreMenuItem[] = [
  {
    id: 'opportunities',
    group: 'Discover',
    label: 'Opportunities board',
    labelId: 'Papan peluang',
    description: 'Browse open roles by skill, track, and campus.',
    descriptionId: 'Jelajahi peran terbuka berdasarkan skill, jalur, dan kampus.',
    href: '/opportunities',
    icon: Compass,
  },
  {
    id: 'talent',
    group: 'Discover',
    label: 'Talent directory',
    labelId: 'Direktori talenta',
    description: 'Find verified student builders ready to join a squad.',
    descriptionId: 'Temukan mahasiswa terverifikasi yang siap bergabung dalam tim.',
    href: '/talent',
    icon: Users,
  },
  {
    id: 'featured',
    group: 'Discover',
    label: 'Featured roles',
    labelId: 'Peran unggulan',
    description: 'Priority and fresh openings hiring this week.',
    descriptionId: 'Lowongan prioritas dan terbaru yang dibuka minggu ini.',
    href: '/#featured-roles',
    icon: Bookmark,
  },
  {
    id: 'how-it-works',
    group: 'Discover',
    label: 'How matching works',
    labelId: 'Cara kerja pencocokan',
    description: 'Verification, skill overlap, and shortlist chat.',
    descriptionId: 'Verifikasi, kecocokan skill, dan obrolan shortlist.',
    href: '/#how-it-works',
    icon: BookOpen,
  },
  {
    id: 'post-project',
    group: 'Build',
    label: 'Post a project',
    labelId: 'Buat proyek',
    description: 'Publish open roles and review matched pitches.',
    descriptionId: 'Publikasikan peran terbuka dan tinjau lamaran yang cocok.',
    href: '/projects/create',
    icon: PlusCircle,
  },
  {
    id: 'dashboard',
    group: 'Build',
    label: 'Dashboard',
    labelId: 'Dasbor',
    description: 'Track incoming applicants, pitches, and invites.',
    descriptionId: 'Pantau pelamar masuk, pengajuan, dan undangan.',
    href: '/dashboard',
    icon: LayoutDashboard,
    signedInOnly: true,
  },
  {
    id: 'messages',
    group: 'Build',
    label: 'Messages',
    labelId: 'Pesan',
    description: 'Coordinate in private shortlist threads.',
    descriptionId: 'Berkoordinasi di utas shortlist privat.',
    href: '/messages',
    icon: MessageSquare,
    signedInOnly: true,
  },
  {
    id: 'settings',
    group: 'Build',
    label: 'Settings',
    labelId: 'Pengaturan',
    description: 'Manage profile media, notifications, and plan.',
    descriptionId: 'Kelola media profil, notifikasi, dan paket.',
    href: '/settings',
    icon: Settings,
    signedInOnly: true,
  },
  {
    id: 'pricing',
    group: 'Support',
    label: 'Pricing & plans',
    labelId: 'Harga & paket',
    description: 'Free to browse, Plus Rp 15.000, Pro Rp 25.000.',
    descriptionId: 'Gratis menjelajah, Plus Rp 15.000, Pro Rp 25.000.',
    href: '/pricing',
    icon: CreditCard,
  },
  {
    id: 'about',
    group: 'Support',
    label: 'About SkillForge',
    labelId: 'Tentang SkillForge',
    description: 'Verified Indonesian campus network overview.',
    descriptionId: 'Gambaran jaringan kampus terverifikasi di Indonesia.',
    href: '/about',
    icon: Building2,
  },
  {
    id: 'help',
    group: 'Support',
    label: 'Help & FAQ',
    labelId: 'Bantuan & FAQ',
    description: 'Domain verification, matching, and privacy answers.',
    descriptionId: 'Jawaban seputar verifikasi domain, pencocokan, dan privasi.',
    href: '/help',
    icon: HelpCircle,
  },
];
