export interface ExploreMenuItem {
  label: string;
  description: string;
  href: string;
  src: string;
  srcDark?: string;
  alt: string;
  signedInOnly?: boolean;
}

function emblem(glyph: string, from: string, to: string, dark = false) {
  const paper = dark ? '#1c2033' : '#fffdf8';
  const ink = dark ? '#9ca3c2' : '#1f2a24';
  const stage = dark ? '#131624' : '#fffdf8';
  const glyphArt = glyph
    .replaceAll('#fffdf8', paper)
    .replaceAll('#0a0f1d', dark ? '#0b0c14' : '#0a0f1d');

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
        <path d="M32 0H0V32" fill="none" stroke="${ink}" stroke-opacity=".08"/>
      </pattern>
    </defs>
    <rect width="512" height="512" rx="78" fill="${stage}"/>
    <rect width="512" height="512" rx="78" fill="url(#halo)"/>
    <rect x="28" y="28" width="456" height="456" rx="56" fill="url(#grid)" stroke="${ink}" stroke-opacity=".08"/>
    <circle cx="256" cy="256" r="168" fill="none" stroke="url(#g)" stroke-opacity=".35" stroke-width="2"/>
    <circle cx="256" cy="256" r="198" fill="none" stroke="${ink}" stroke-opacity=".08" stroke-dasharray="2 12"/>
    ${glyphArt}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const BOARD_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <rect x="146" y="166" width="220" height="148" rx="24" fill="#fffdf8"/>
    <path d="M174 206h96M174 238h140M174 270h64"/>
    <circle cx="330" cy="286" r="26" fill="#0a0f1d"/>
    <path d="M330 266v-10M330 316v-10M310 286h-10M360 286h-10"/>
    <path d="M350 196l-26 26" stroke-opacity=".6"/>
  </g>`;

const TALENT_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <circle cx="256" cy="164" r="38" fill="#fffdf8"/>
    <circle cx="172" cy="342" r="34" fill="#fffdf8"/>
    <circle cx="340" cy="342" r="34" fill="#fffdf8"/>
    <path d="M228 198l-38 112M284 198l38 112M206 342h100"/>
    <path d="M256 204v104" stroke-dasharray="3 14" stroke-opacity=".6"/>
    <circle cx="256" cy="164" r="12" fill="url(#g)" stroke="none"/>
    <circle cx="172" cy="342" r="10" fill="url(#g)" stroke="none"/>
    <circle cx="340" cy="342" r="10" fill="url(#g)" stroke="none"/>
  </g>`;

const FEATURED_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <rect x="150" y="228" width="212" height="126" rx="22" fill="#fffdf8"/>
    <path d="M204 228v-26c0-12 10-22 22-22h60c12 0 22 10 22 22v26"/>
    <path d="M150 270h212M232 270v18h48v-18"/>
    <path d="M256 116l10 26 28 2-22 18 7 27-23-14-23 14 7-27-22-18 28-2z" fill="url(#g)" stroke="none"/>
  </g>`;

const HOW_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M158 342h56v-58h58v-58h70" stroke-dasharray="2 15" stroke-opacity=".7"/>
    <rect x="134" y="342" width="48" height="48" rx="13" fill="#fffdf8"/>
    <rect x="214" y="284" width="48" height="48" rx="13" fill="#fffdf8"/>
    <rect x="294" y="226" width="48" height="48" rx="13" fill="#fffdf8"/>
    <path d="M374 198l24 24-24 24"/>
  </g>`;

const POST_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M156 238h200c0 44-36 68-76 68h-48c-40 0-76-24-76-68z" fill="#fffdf8"/>
    <path d="M214 306v30h84v-30M190 356h132"/>
    <path d="M256 116v58M227 145h58"/>
    <path d="M138 214l-20 20M374 214l20 20" stroke-opacity=".45"/>
  </g>`;

const DASHBOARD_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <rect x="140" y="156" width="232" height="200" rx="24" fill="#fffdf8"/>
    <path d="M140 208h232M212 156v200"/>
    <path d="M166 244h22M166 276h22M166 308h22" stroke-opacity=".55"/>
    <path d="M238 306l24-32 22 18 28-46 22 14"/>
  </g>`;

const MESSAGES_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M158 176h164c14 0 26 12 26 26v80c0 14-12 26-26 26h-56l-46 38v-38h-62c-14 0-26-12-26-26v-80c0-14 12-26 26-26z" fill="#fffdf8"/>
    <path d="M322 236h30c14 0 26 12 26 26v54c0 14-12 26-26 26h-34l-30 24v-24h-12" stroke-opacity=".6"/>
    <circle cx="206" cy="244" r="6" fill="url(#g)" stroke="none"/>
    <circle cx="244" cy="244" r="6" fill="url(#g)" stroke="none"/>
    <circle cx="282" cy="244" r="6" fill="url(#g)" stroke="none"/>
  </g>`;

const SETTINGS_GLYPH = `
  <g stroke="url(#g)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <circle cx="256" cy="256" r="48" fill="#fffdf8"/>
    <circle cx="256" cy="256" r="92" stroke-dasharray="22 14"/>
    <circle cx="256" cy="256" r="132" stroke-opacity=".35" stroke-dasharray="4 18"/>
    <path d="M256 178v30M256 304v30M178 256h30M304 256h30" stroke-opacity=".5"/>
  </g>`;

const HELP_GLYPH = `
  <g stroke="url(#g)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M256 134l106 61v122l-106 61-106-61V195z" fill="#fffdf8"/>
    <path d="M224 220c0-20 14-34 34-34s34 12 34 32c0 18-12 24-24 32-8 6-12 12-12 24"/>
    <circle cx="256" cy="330" r="7" fill="url(#g)" stroke="none"/>
  </g>`;

function makeItem(
  base: Omit<ExploreMenuItem, 'src' | 'srcDark'>,
  glyph: string,
  from: string,
  to: string
): ExploreMenuItem {
  return {
    ...base,
    src: emblem(glyph, from, to, false),
    srcDark: emblem(glyph, from, to, true),
  };
}

export const EXPLORE_MENU: ExploreMenuItem[] = [
  makeItem(
    {
      label: 'Opportunities Board',
      description: 'Browse open roles by skill and campus.',
      href: '/opportunities',
      alt: 'Opportunities Board emblem',
    },
    BOARD_GLYPH,
    '#1f6f4a',
    '#1d4f91'
  ),
  makeItem(
    {
      label: 'Talent Directory',
      description: 'Find verified student builders by skill.',
      href: '/talent',
      alt: 'Talent Directory emblem',
    },
    TALENT_GLYPH,
    '#a87624',
    '#7f3b3b'
  ),
  makeItem(
    {
      label: 'Featured Roles',
      description: 'Hand-picked openings this week.',
      href: '/#featured-roles',
      alt: 'Featured Roles emblem',
    },
    FEATURED_GLYPH,
    '#7f3b3b',
    '#4a447f'
  ),
  makeItem(
    {
      label: 'How It Works',
      description: 'From profile to accepted role.',
      href: '/#how-it-works',
      alt: 'How It Works emblem',
    },
    HOW_GLYPH,
    '#a87624',
    '#1f6f4a'
  ),
  makeItem(
    {
      label: 'Post Project',
      description: 'Publish a role and review pitches.',
      href: '/projects/create',
      alt: 'Post Project emblem',
    },
    POST_GLYPH,
    '#a87624',
    '#7f3b3b'
  ),
  makeItem(
    {
      label: 'Dashboard',
      description: 'Track applicants and decisions.',
      href: '/dashboard',
      alt: 'Dashboard emblem',
      signedInOnly: true,
    },
    DASHBOARD_GLYPH,
    '#1d4f91',
    '#4a447f'
  ),
  makeItem(
    {
      label: 'Messages',
      description: 'Coordinate with shortlisted teammates.',
      href: '/messages',
      alt: 'Messages emblem',
      signedInOnly: true,
    },
    MESSAGES_GLYPH,
    '#2f6f6a',
    '#1f6f4a'
  ),
  makeItem(
    {
      label: 'Settings',
      description: 'Manage your profile and account.',
      href: '/settings',
      alt: 'Settings emblem',
      signedInOnly: true,
    },
    SETTINGS_GLYPH,
    '#4a447f',
    '#1d4f91'
  ),
  makeItem(
    {
      label: 'Help & FAQ',
      description: 'Verification, matching, and privacy answers.',
      href: '/help',
      alt: 'Help and FAQ emblem',
    },
    HELP_GLYPH,
    '#a87624',
    '#1f6f4a'
  ),
];
