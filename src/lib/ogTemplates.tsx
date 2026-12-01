import React from 'react';

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export type StaticOgTopic =
  | 'home'
  | 'opportunities'
  | 'talent'
  | 'pricing'
  | 'about'
  | 'login';

export interface StaticOgPreset {
  topic: StaticOgTopic;
  badge: string;
  headline: string;
  subtitle: string;
  footerChips: string[];
  cardHeader: string;
  cardTitle: string;
  cardMeta: string;
  cardAccentBadge: string;
  cardAccentColor: string;
  cardRows: Array<{ label: string; value: string; dotColor: string }>;
  cardTags: string[];
  cardCta: string;
}

export const STATIC_OG_PRESETS: Record<StaticOgTopic, StaticOgPreset> = {
  home: {
    topic: 'home',
    badge: 'VERIFIED CAMPUS NETWORK',
    headline: 'Build your campus squad by real skill match.',
    subtitle:
      'Discover hackathons, student startups, and UKM teams across 41+ universities with live compatibility scores.',
    footerChips: ['UI', 'ITB', 'UGM', 'BINUS', 'UC', 'ITS'],
    cardHeader: 'SMART MATCH ENGINE',
    cardTitle: 'Campus Autonomous Drone',
    cardMeta: 'ITS · Hardware & Web Squad',
    cardAccentBadge: '94% Match',
    cardAccentColor: '#4cc38a',
    cardRows: [
      { label: 'Frontend & Telemetry UI', value: 'Open', dotColor: '#4cc38a' },
      { label: 'Embedded Flight Control', value: 'Open', dotColor: '#ff5e3a' },
      { label: 'Product & Pitch Lead', value: 'Filled', dotColor: '#8a847a' },
    ],
    cardTags: ['Next.js', 'TypeScript', 'Python', 'Figma'],
    cardCta: 'Pitch Your Role ->',
  },
  opportunities: {
    topic: 'opportunities',
    badge: 'OPEN ROLES BOARD',
    headline: 'Browse open campus roles built for your stack.',
    subtitle:
      'Filter student projects, hackathons, and UKM oprec by campus, category, and real skill overlap.',
    footerChips: ['Hackathon', 'Startup / MVP', 'UKM Tech', 'Capstone'],
    cardHeader: 'LIVE RECRUITMENT FEED',
    cardTitle: 'Cross-Campus Opportunities',
    cardMeta: 'Sorted by Best Skill Fit',
    cardAccentBadge: 'Open Now',
    cardAccentColor: '#ff5e3a',
    cardRows: [
      { label: 'Full-Stack Web Developer', value: '96% Fit', dotColor: '#4cc38a' },
      { label: 'UI/UX Product Designer', value: '88% Fit', dotColor: '#38bdf8' },
      { label: 'Growth & Sponsorship', value: '75% Fit', dotColor: '#f59e0b' },
    ],
    cardTags: ['React', 'Supabase', 'UI/UX Design', 'Pitching'],
    cardCta: 'Explore Open Roles ->',
  },
  talent: {
    topic: 'talent',
    badge: 'VERIFIED CAMPUS BUILDERS',
    headline: 'Recruit verified student builders across campuses.',
    subtitle:
      'Search portfolios, peer vouches, and majors across .ac.id and .edu students ready to join squads.',
    footerChips: ['41+ Campuses', 'Peer Vouches', 'Direct Invites'],
    cardHeader: 'TALENT DIRECTORY',
    cardTitle: 'Adrian Pratama',
    cardMeta: 'Universitas Indonesia · CS 2024',
    cardAccentBadge: '4.9 Trust',
    cardAccentColor: '#f59e0b',
    cardRows: [
      { label: 'Availability', value: 'Open to Squads', dotColor: '#4cc38a' },
      { label: 'Verified Skills', value: '5 Endorsed', dotColor: '#38bdf8' },
      { label: 'Campus Status', value: '.ac.id Verified', dotColor: '#ff5e3a' },
    ],
    cardTags: ['Next.js', 'TypeScript', 'PostgreSQL', 'Figma'],
    cardCta: 'Invite to Squad ->',
  },
  pricing: {
    topic: 'pricing',
    badge: 'PLANS & CARD FX',
    headline: 'Boost recruitment & customize your project card.',
    subtitle:
      'Start free as a student explorer, or unlock Pro priority placement, unlimited invites, and holographic card styles.',
    footerChips: ['Explorer Free', 'Plus Tier', 'Pro Builder', 'QRIS Instant'],
    cardHeader: 'CAMPUS TIERS & BOOSTS',
    cardTitle: 'Pro Builder & Card Studio',
    cardMeta: 'Instant QRIS Activation',
    cardAccentBadge: 'Pro Highlight',
    cardAccentColor: '#f59e0b',
    cardRows: [
      { label: 'Featured Board Priority', value: 'Included', dotColor: '#f59e0b' },
      { label: 'Unlimited Squad Invites', value: 'Included', dotColor: '#4cc38a' },
      { label: 'Custom Foil & Glow FX', value: 'Add-on Ready', dotColor: '#38bdf8' },
    ],
    cardTags: ['Pro Tier', 'Project Boost', 'Card Themes'],
    cardCta: 'View Campus Plans ->',
  },
  about: {
    topic: 'about',
    badge: 'HOW SKILLFORGE WORKS',
    headline: 'From campus email to shipped student teams.',
    subtitle:
      'Verified university identity, transparent skill-gap scoring, and direct E2EE squad messaging in one console.',
    footerChips: ['Verify .ac.id', 'Skill Match', 'Ship Together'],
    cardHeader: '3-STEP WORKFLOW',
    cardTitle: 'Campus Squad Assembly',
    cardMeta: 'Zero Spam · Student-Only',
    cardAccentBadge: 'Verified',
    cardAccentColor: '#4cc38a',
    cardRows: [
      { label: '01 · University Verification', value: '.ac.id / .edu', dotColor: '#ff5e3a' },
      { label: '02 · Transparent Match %', value: 'Matched vs Missing', dotColor: '#38bdf8' },
      { label: '03 · Direct Coordination', value: 'E2EE & WhatsApp', dotColor: '#4cc38a' },
    ],
    cardTags: ['Hackathons', 'UKM Oprec', 'Research', 'MVPs'],
    cardCta: 'Start Building ->',
  },
  login: {
    topic: 'login',
    badge: 'UNIVERSITY PORTAL',
    headline: 'Sign in with your university Google account.',
    subtitle:
      'Campus-only verification (.ac.id & .edu) with smart email autofill suggestions you can accept or decline.',
    footerChips: ['Google OAuth', 'Email OTP', 'Auto-Detect Campus'],
    cardHeader: 'CAMPUS GATE',
    cardTitle: 'Student-Only Access',
    cardMeta: 'Instant Campus Detection',
    cardAccentBadge: '.ac.id / .edu',
    cardAccentColor: '#4cc38a',
    cardRows: [
      { label: 'Google University Login', value: 'Verified', dotColor: '#4cc38a' },
      { label: 'Personal @gmail.com', value: 'Blocked', dotColor: '#ff5e3a' },
      { label: 'Profile Email Autofill', value: 'Optional', dotColor: '#f59e0b' },
    ],
    cardTags: ['Google OAuth', 'Password', '6-Digit OTP'],
    cardCta: 'Enter SkillForge ->',
  },
};

export interface DynamicProjectOgData {
  title: string;
  description: string;
  category: string;
  universityName: string;
  universityShort: string;
  status: string;
  isCrossCampus?: boolean;
  isPro?: boolean;
  roles: Array<{ roleTitle: string; status: string; skills: string[] }>;
}

export interface DynamicProfileOgData {
  fullName: string;
  universityName: string;
  universityShort: string;
  major: string;
  cohortYear: number;
  bio: string;
  skills: string[];
  trustScore: number | null;
  vouchCount: number;
  isAvailable: boolean;
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function SkillForgeKeystoneSvg() {
  return (
    <svg width="38" height="38" viewBox="0 0 32 32" fill="none">
      <path
        d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
        fill="#F7F4EE"
      />
      <path
        d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
        fill="#F7F4EE"
      />
      <rect x="13" y="13" width="6" height="6" rx="1.5" fill="#FF5E3A" />
    </svg>
  );
}

interface OgShellProps {
  badge: string;
  headline: string;
  subtitle: string;
  footerChips: string[];
  cardHeader: string;
  cardTitle: string;
  cardMeta: string;
  cardAccentBadge: string;
  cardAccentColor: string;
  cardRows: Array<{ label: string; value: string; dotColor: string }>;
  cardTags: string[];
  cardCta: string;
}

function OgEditorialShell({
  badge,
  headline,
  subtitle,
  footerChips,
  cardHeader,
  cardTitle,
  cardMeta,
  cardAccentBadge,
  cardAccentColor,
  cardRows,
  cardTags,
  cardCta,
}: OgShellProps) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        backgroundImage: 'linear-gradient(135deg, #100f0e 0%, #171513 55%, #231814 100%)',
        color: '#f7f4ee',
        padding: '44px 52px',
        fontFamily: 'sans-serif',
      }}
    >
      {/* Atmospheric Ember & Gold Glows */}
      <div
        style={{
          position: 'absolute',
          top: '-140px',
          right: '-100px',
          width: '560px',
          height: '560px',
          borderRadius: '9999px',
          backgroundImage:
            'radial-gradient(circle, rgba(255,94,58,0.34) 0%, rgba(255,94,58,0.08) 45%, rgba(255,94,58,0) 72%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-180px',
          left: '-120px',
          width: '480px',
          height: '480px',
          borderRadius: '9999px',
          backgroundImage:
            'radial-gradient(circle, rgba(245,158,11,0.22) 0%, rgba(245,158,11,0) 70%)',
        }}
      />

      {/* Top Brand + Topic Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <SkillForgeKeystoneSvg />
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: '30px', fontWeight: 700, letterSpacing: '-0.02em' }}>
            <span style={{ color: '#f7f4ee' }}>Skill</span>
            <span style={{ color: '#ff5e3a' }}>Forge</span>
          </div>
          <div
            style={{
              marginLeft: '10px',
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(255, 94, 58, 0.16)',
              border: '1px solid rgba(255, 94, 58, 0.45)',
              color: '#ff9b82',
              fontSize: '14px',
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            {badge}
          </div>
        </div>

        <div
          style={{
            fontSize: '16px',
            fontWeight: 600,
            color: '#b8b0a4',
          }}
        >
          skillforge.my.id
        </div>
      </div>

      {/* Main Two-Column Showcase */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '38px',
          width: '100%',
        }}
      >
        {/* Left Story Column */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            gap: '18px',
          }}
        >
          <div
            style={{
              fontSize: headline.length > 52 ? '42px' : '48px',
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: '#fdfbf7',
            }}
          >
            {headline}
          </div>
          <div
            style={{
              fontSize: '21px',
              lineHeight: 1.42,
              color: '#c7bfb3',
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Right Floating UI Card */}
        <div
          style={{
            width: '440px',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: '22px',
            backgroundColor: '#1b1917',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
            overflow: 'hidden',
          }}
        >
          {/* Top Gradient Accent Rule */}
          <div
            style={{
              width: '100%',
              height: '5px',
              backgroundImage: 'linear-gradient(90deg, #ff5e3a 0%, #f59e0b 55%, #38bdf8 100%)',
            }}
          />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '22px 24px',
              gap: '14px',
            }}
          >
            {/* Card Header Row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#9e9589',
                }}
              >
                {cardHeader}
              </span>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: `1px solid ${cardAccentColor}`,
                  color: cardAccentColor,
                  fontSize: '13px',
                  fontWeight: 700,
                }}
              >
                {cardAccentBadge}
              </span>
            </div>

            {/* Card Title & Meta */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div
                style={{
                  fontSize: '22px',
                  fontWeight: 700,
                  color: '#fdfbf7',
                  lineHeight: 1.2,
                }}
              >
                {cardTitle}
              </div>
              <div style={{ fontSize: '14px', color: '#aaa398', fontWeight: 500 }}>
                {cardMeta}
              </div>
            </div>

            {/* Card Detail Rows */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '12px',
                borderRadius: '14px',
                backgroundColor: '#131210',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              {cardRows.slice(0, 3).map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '14px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#efe9de' }}>
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '9999px',
                        backgroundColor: row.dotColor,
                      }}
                    />
                    <span>{truncateText(row.label, 28)}</span>
                  </div>
                  <span style={{ color: '#b8b0a4', fontWeight: 600, fontSize: '13px' }}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Skill / Topic Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {cardTags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    backgroundColor: '#262320',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: '#e5dfd5',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Card CTA Pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                padding: '10px 14px',
                borderRadius: '12px',
                backgroundImage: 'linear-gradient(90deg, #e04826 0%, #ff5e3a 100%)',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 700,
              }}
            >
              {cardCta}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Chips Strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          paddingTop: '18px',
          width: '100%',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {footerChips.slice(0, 6).map((chip) => (
            <span
              key={chip}
              style={{
                padding: '5px 12px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#dfd8cc',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              {chip}
            </span>
          ))}
        </div>
        <span style={{ fontSize: '14px', color: '#9e9589', fontWeight: 600 }}>
          Campus Project &amp; Squad Matching
        </span>
      </div>
    </div>
  );
}

export function renderStaticOgTemplate(topic: StaticOgTopic) {
  const preset = STATIC_OG_PRESETS[topic] ?? STATIC_OG_PRESETS.home;
  return (
    <OgEditorialShell
      badge={preset.badge}
      headline={preset.headline}
      subtitle={preset.subtitle}
      footerChips={preset.footerChips}
      cardHeader={preset.cardHeader}
      cardTitle={preset.cardTitle}
      cardMeta={preset.cardMeta}
      cardAccentBadge={preset.cardAccentBadge}
      cardAccentColor={preset.cardAccentColor}
      cardRows={preset.cardRows}
      cardTags={preset.cardTags}
      cardCta={preset.cardCta}
    />
  );
}

export function renderProjectOgTemplate(project: DynamicProjectOgData) {
  const openRoles = project.roles.filter((r) => r.status === 'Open');
  const allSkills = Array.from(new Set(project.roles.flatMap((r) => r.skills))).slice(0, 4);
  const roleRows = (openRoles.length > 0 ? openRoles : project.roles)
    .slice(0, 3)
    .map((r) => ({
      label: r.roleTitle,
      value: r.status,
      dotColor: r.status === 'Open' ? '#4cc38a' : '#8a847a',
    }));

  if (roleRows.length === 0) {
    roleRows.push({
      label: 'General Contributors',
      value: project.status,
      dotColor: '#4cc38a',
    });
  }

  const footerChips = [
    project.universityShort,
    project.category,
    project.isCrossCampus ? 'Cross-Campus Open' : 'Campus Scoped',
    `${openRoles.length} Open Role${openRoles.length === 1 ? '' : 's'}`,
  ];

  return (
    <OgEditorialShell
      badge={project.isPro ? 'PRO FEATURED PROJECT' : 'CAMPUS PROJECT RECRUITMENT'}
      headline={truncateText(project.title, 62)}
      subtitle={truncateText(project.description, 128)}
      footerChips={footerChips}
      cardHeader={`${project.universityShort} · ${project.category.toUpperCase()}`}
      cardTitle={truncateText(project.title, 34)}
      cardMeta={project.universityName}
      cardAccentBadge={project.status === 'Open' ? `${openRoles.length} Open` : 'Closed'}
      cardAccentColor={project.status === 'Open' ? '#4cc38a' : '#8a847a'}
      cardRows={roleRows}
      cardTags={allSkills.length > 0 ? allSkills : [project.category, project.universityShort]}
      cardCta="View Roles & Apply ->"
    />
  );
}

export function renderProfileOgTemplate(profile: DynamicProfileOgData) {
  const rows: Array<{ label: string; value: string; dotColor: string }> = [
    {
      label: profile.major || 'University Student',
      value: `Class of ${profile.cohortYear}`,
      dotColor: '#38bdf8',
    },
    {
      label: 'Campus Affiliation',
      value: `${profile.universityShort} Verified`,
      dotColor: '#ff5e3a',
    },
    {
      label: profile.vouchCount > 0 ? `${profile.vouchCount} Peer Vouches` : 'Squad Status',
      value: profile.isAvailable ? 'Available' : 'In Team',
      dotColor: profile.isAvailable ? '#4cc38a' : '#f59e0b',
    },
  ];

  return (
    <OgEditorialShell
      badge="VERIFIED STUDENT BUILDER"
      headline={truncateText(profile.fullName, 44)}
      subtitle={
        profile.bio
          ? truncateText(profile.bio, 128)
          : `${profile.major || 'Student'} at ${profile.universityName} · Class of ${profile.cohortYear}`
      }
      footerChips={[
        profile.universityShort,
        profile.major || 'Campus Builder',
        `Class of ${profile.cohortYear}`,
      ]}
      cardHeader="STUDENT PROFILE"
      cardTitle={truncateText(profile.fullName, 30)}
      cardMeta={`${profile.universityName}`}
      cardAccentBadge={
        profile.trustScore ? `${profile.trustScore.toFixed(1)} Trust` : profile.universityShort
      }
      cardAccentColor={profile.isAvailable ? '#4cc38a' : '#f59e0b'}
      cardRows={rows}
      cardTags={
        profile.skills.length > 0 ? profile.skills.slice(0, 4) : ['Campus Builder', profile.universityShort]
      }
      cardCta="View Profile & Invite ->"
    />
  );
}
