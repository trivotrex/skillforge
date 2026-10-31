export interface ExploreMenuItem {
  label: string;
  description: string;
  href: string;
  src: string;
  alt: string;
  signedInOnly?: boolean;
}

function emblem(glyph: string, from: string, to: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="g" x1="96" y1="80" x2="416" y2="432" gradientUnits="userSpaceOnUse">
        <stop stop-color="${from}"/>
        <stop offset="1" stop-color="${to}"/>
      </linearGradient>
      <radialGradient id="halo" cx="0" cy="0" r="1" gradientTransform="translate(256 230) rotate(90) scale(250)" gradientUnits="userSpaceOnUse">
        <stop stop-color="${from}" stop-opacity=".24"/>
        <stop offset="1" stop-color="${from}" stop-opacity="0"/>
      </radialGradient>
      <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M32 0H0V32" fill="none" stroke="#ffffff" stroke-opacity=".055"/>
      </pattern>
    </defs>
    <rect width="512" height="512" rx="78" fill="#0a0f1d"/>
    <rect width="512" height="512" rx="78" fill="url(#halo)"/>
    <rect x="28" y="28" width="456" height="456" rx="56" fill="url(#grid)" stroke="#ffffff" stroke-opacity=".07"/>
    <circle cx="256" cy="256" r="168" fill="none" stroke="url(#g)" stroke-opacity=".35" stroke-width="2"/>
    <circle cx="256" cy="256" r="198" fill="none" stroke="#ffffff" stroke-opacity=".05" stroke-dasharray="2 12"/>
    ${glyph}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const BOARD_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <rect x="146" y="166" width="220" height="148" rx="24" fill="#0f172a"/>
    <path d="M174 206h96M174 238h140M174 270h64"/>
    <circle cx="330" cy="286" r="26" fill="#0a0f1d"/>
    <path d="M330 266v-10M330 316v-10M310 286h-10M360 286h-10"/>
    <path d="M350 196l-26 26" stroke-opacity=".6"/>
  </g>`;

const TALENT_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <circle cx="256" cy="164" r="38" fill="#0f172a"/>
    <circle cx="172" cy="342" r="34" fill="#0f172a"/>
    <circle cx="340" cy="342" r="34" fill="#0f172a"/>
    <path d="M228 198l-38 112M284 198l38 112M206 342h100"/>
    <path d="M256 204v104" stroke-dasharray="3 14" stroke-opacity=".6"/>
    <circle cx="256" cy="164" r="12" fill="url(#g)" stroke="none"/>
    <circle cx="172" cy="342" r="10" fill="url(#g)" stroke="none"/>
    <circle cx="340" cy="342" r="10" fill="url(#g)" stroke="none"/>
  </g>`;

const QUIZ_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" fill="none">
    <circle cx="256" cy="256" r="104"/>
    <circle cx="256" cy="256" r="58" stroke-opacity=".75"/>
    <circle cx="256" cy="256" r="15" fill="url(#g)" stroke="none"/>
    <path d="M256 120v32M256 360v32M120 256h32M360 256h32"/>
    <path d="M340 172l-20 20M172 340l-20 20M340 340l-20-20M172 172l-20-20" stroke-opacity=".5"/>
  </g>`;

const CAMPUS_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <ellipse cx="256" cy="292" rx="152" ry="54" stroke-opacity=".45"/>
    <path d="M174 306V214l82-46 82 46v92"/>
    <path d="M204 306v-62h46v62M282 306v-62h46v62"/>
    <path d="M256 168v-28"/>
    <circle cx="256" cy="132" r="9" fill="url(#g)" stroke="none"/>
  </g>`;

const FEATURED_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <rect x="150" y="228" width="212" height="126" rx="22" fill="#0f172a"/>
    <path d="M204 228v-26c0-12 10-22 22-22h60c12 0 22 10 22 22v26"/>
    <path d="M150 270h212M232 270v18h48v-18"/>
    <path d="M256 116l10 26 28 2-22 18 7 27-23-14-23 14 7-27-22-18 28-2z" fill="url(#g)" stroke="none"/>
  </g>`;

const HOW_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M158 342h56v-58h58v-58h70" stroke-dasharray="2 15" stroke-opacity=".7"/>
    <rect x="134" y="342" width="48" height="48" rx="13" fill="#0f172a"/>
    <rect x="214" y="284" width="48" height="48" rx="13" fill="#0f172a"/>
    <rect x="294" y="226" width="48" height="48" rx="13" fill="#0f172a"/>
    <path d="M374 198l24 24-24 24"/>
  </g>`;

const POST_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M156 238h200c0 44-36 68-76 68h-48c-40 0-76-24-76-68z" fill="#0f172a"/>
    <path d="M214 306v30h84v-30M190 356h132"/>
    <path d="M256 116v58M227 145h58"/>
    <path d="M138 214l-20 20M374 214l20 20" stroke-opacity=".45"/>
  </g>`;

const DASHBOARD_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <rect x="140" y="156" width="232" height="200" rx="24" fill="#0f172a"/>
    <path d="M140 208h232M212 156v200"/>
    <path d="M166 244h22M166 276h22M166 308h22" stroke-opacity=".55"/>
    <path d="M238 306l24-32 22 18 28-46 22 14"/>
  </g>`;

const MESSAGES_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M158 176h164c14 0 26 12 26 26v80c0 14-12 26-26 26h-56l-46 38v-38h-62c-14 0-26-12-26-26v-80c0-14 12-26 26-26z" fill="#0f172a"/>
    <path d="M322 236h30c14 0 26 12 26 26v54c0 14-12 26-26 26h-34l-30 24v-24h-12" stroke-opacity=".6"/>
    <circle cx="206" cy="244" r="6" fill="url(#g)" stroke="none"/>
    <circle cx="244" cy="244" r="6" fill="url(#g)" stroke="none"/>
    <circle cx="282" cy="244" r="6" fill="url(#g)" stroke="none"/>
  </g>`;

const SETTINGS_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <circle cx="256" cy="256" r="48" fill="#0f172a"/>
    <circle cx="256" cy="256" r="92" stroke-dasharray="22 14"/>
    <circle cx="256" cy="256" r="132" stroke-opacity=".35" stroke-dasharray="4 18"/>
    <path d="M256 178v30M256 304v30M178 256h30M304 256h30" stroke-opacity=".5"/>
  </g>`;

const HELP_GLYPH = `
  <g stroke="url(#g)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M256 134l106 61v122l-106 61-106-61V195z" fill="#0f172a"/>
    <path d="M224 220c0-20 14-34 34-34s34 12 34 32c0 18-12 24-24 32-8 6-12 12-12 24"/>
    <circle cx="256" cy="330" r="7" fill="url(#g)" stroke="none"/>
  </g>`;

export const EXPLORE_MENU: ExploreMenuItem[] = [
  {
    label: 'Opportunities Board',
    description: 'Browse open roles by skill and campus.',
    href: '/#opportunities-board',
    src: emblem(BOARD_GLYPH, '#38bdf8', '#6366f1'),
    alt: 'Opportunities Board emblem',
  },
  {
    label: 'Talent Directory',
    description: 'Find verified student builders by skill.',
    href: '/talent',
    src: emblem(TALENT_GLYPH, '#fbbf24', '#f97316'),
    alt: 'Talent Directory emblem',
  },
  {
    label: 'Match Quiz',
    description: 'Score every role in 30 seconds.',
    href: '/#match-quiz',
    src: emblem(QUIZ_GLYPH, '#22d3ee', '#3b82f6'),
    alt: 'Match Quiz emblem',
  },
  {
    label: 'Campus Spotlight',
    description: 'See the most active campuses.',
    href: '/#campus-carousel',
    src: emblem(CAMPUS_GLYPH, '#34d399', '#0ea5e9'),
    alt: 'Campus Spotlight emblem',
  },
  {
    label: 'Featured Roles',
    description: 'Hand-picked openings this week.',
    href: '/#featured-roles',
    src: emblem(FEATURED_GLYPH, '#f472b6', '#a855f7'),
    alt: 'Featured Roles emblem',
  },
  {
    label: 'How It Works',
    description: 'From profile to accepted role.',
    href: '/#how-it-works',
    src: emblem(HOW_GLYPH, '#facc15', '#22c55e'),
    alt: 'How It Works emblem',
  },
  {
    label: 'Post Project',
    description: 'Publish a role and review pitches.',
    href: '/projects/create',
    src: emblem(POST_GLYPH, '#fb923c', '#f43f5e'),
    alt: 'Post Project emblem',
  },
  {
    label: 'Dashboard',
    description: 'Track applicants and decisions.',
    href: '/dashboard',
    src: emblem(DASHBOARD_GLYPH, '#60a5fa', '#818cf8'),
    alt: 'Dashboard emblem',
    signedInOnly: true,
  },
  {
    label: 'Messages',
    description: 'Coordinate with shortlisted teammates.',
    href: '/messages',
    src: emblem(MESSAGES_GLYPH, '#2dd4bf', '#38bdf8'),
    alt: 'Messages emblem',
    signedInOnly: true,
  },
  {
    label: 'Settings',
    description: 'Manage your profile and account.',
    href: '/settings',
    src: emblem(SETTINGS_GLYPH, '#c084fc', '#6366f1'),
    alt: 'Settings emblem',
    signedInOnly: true,
  },
  {
    label: 'Help & FAQ',
    description: 'Verification, matching, and privacy answers.',
    href: '/help',
    src: emblem(HELP_GLYPH, '#fbbf24', '#38bdf8'),
    alt: 'Help and FAQ emblem',
  },
];
