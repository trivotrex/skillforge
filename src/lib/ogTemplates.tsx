import React from 'react';

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export type StaticOgTopic =
  | 'home'
  | 'opportunities'
  | 'talent'
  | 'pricing'
  | 'about'
  | 'login';

export interface OgRoleCardItem {
  category: string;
  metaRight: string;
  metaRightHighlight?: boolean;
  roleTitle: string;
  projectTitle: string;
  scope: string;
  ctaLabel?: string;
}

export interface OgDetailCard {
  header: string;
  title: string;
  meta: string;
  accentBadge: string;
  accentTone?: 'terracotta' | 'emerald' | 'amber';
  rows: Array<{ label: string; value: string }>;
  tags: string[];
  cta: string;
}

export interface StaticOgPreset {
  topic: StaticOgTopic;
  badge: string;
  headlineLines: string[];
  headlineAccent?: string;
  subtitle: string;
  primaryCta?: string;
  secondaryCta?: string;
  footerChips: string[];
  footerNote: string;
  roleCards?: OgRoleCardItem[];
  detailCard?: OgDetailCard;
}

export const STATIC_OG_PRESETS: Record<StaticOgTopic, StaticOgPreset> = {
  home: {
    topic: 'home',
    badge: 'VERIFIED CAMPUS NETWORK',
    headlineLines: ['Behind every great', 'campus event is'],
    headlineAccent: 'its crew.',
    subtitle:
      'Find verified teammates across campus committees, organizations, competitions, and student projects.',
    primaryCta: 'Browse Open Roles ->',
    secondaryCta: 'Post an Opening',
    footerChips: ['UI', 'ITB', 'UGM', 'BINUS', 'UB', 'ITS'],
    footerNote: 'Committees · Organizations · Competitions',
    roleCards: [
      {
        category: 'Campus Event',
        metaRight: 'Rolling',
        roleTitle: 'Event Ops Lead',
        projectTitle: 'National Tech Summit',
        scope: 'UI · Open',
        ctaLabel: 'View role ->',
      },
      {
        category: 'Competition / Lomba',
        metaRight: 'Closes Dec 24',
        roleTitle: 'UI/UX & Pitch Lead',
        projectTitle: 'Business Case Squad',
        scope: 'ITB · Open',
        ctaLabel: 'View role ->',
      },
      {
        category: 'Organization / UKM',
        metaRight: 'Open Now',
        roleTitle: 'Frontend Developer',
        projectTitle: 'UKM Robotics & AI',
        scope: 'UGM · Open',
        ctaLabel: 'View role ->',
      },
    ],
  },
  opportunities: {
    topic: 'opportunities',
    badge: 'OPEN ROLES BOARD',
    headlineLines: ['Browse campus roles', 'built for your'],
    headlineAccent: 'skills.',
    subtitle:
      'Filter kepanitiaan, UKM oprec, competition teams, and student startups by campus and real skill overlap.',
    primaryCta: 'Explore Open Roles ->',
    secondaryCta: 'Match My Skills',
    footerChips: ['Kepanitiaan', 'UKM / Org', 'Lomba / Hackathon', 'Startup / MVP'],
    footerNote: 'Sorted by Real Skill Match',
    roleCards: [
      {
        category: 'Hackathon',
        metaRight: '96% Match',
        metaRightHighlight: true,
        roleTitle: 'Full-Stack Developer',
        projectTitle: 'Garuda Civic AI',
        scope: 'UI · Open',
        ctaLabel: 'Apply role ->',
      },
      {
        category: 'Campus Event',
        metaRight: '88% Match',
        metaRightHighlight: true,
        roleTitle: 'Creative & Stage Lead',
        projectTitle: 'Technofest 2026',
        scope: 'ITB · Open',
        ctaLabel: 'Apply role ->',
      },
      {
        category: 'Club / UKM',
        metaRight: '82% Match',
        metaRightHighlight: true,
        roleTitle: 'Product Designer',
        projectTitle: 'BEM Digital Lab',
        scope: 'UGM · Open',
        ctaLabel: 'Apply role ->',
      },
    ],
  },
  talent: {
    topic: 'talent',
    badge: 'VERIFIED CAMPUS BUILDERS',
    headlineLines: ['Recruit verified', 'student builders'],
    headlineAccent: 'across campuses.',
    subtitle:
      'Search portfolios, peer vouches, and majors across .ac.id and .edu students ready to join squads.',
    footerChips: ['41+ Campuses', 'Peer Vouches', 'Direct Invites'],
    footerNote: 'Campus Talent Directory',
    detailCard: {
      header: 'TALENT DIRECTORY',
      title: 'Adrian Pratama',
      meta: 'Universitas Indonesia · CS 2024',
      accentBadge: '4.9 Trust',
      accentTone: 'amber',
      rows: [
        { label: 'Availability', value: 'Open to Squads' },
        { label: 'Verified Skills', value: '5 Endorsed' },
        { label: 'Campus Status', value: '.ac.id Verified' },
      ],
      tags: ['Next.js', 'TypeScript', 'PostgreSQL', 'Figma'],
      cta: 'Invite to Squad ->',
    },
  },
  pricing: {
    topic: 'pricing',
    badge: 'PLANS & CARD FX',
    headlineLines: ['Boost recruitment &', 'customize your'],
    headlineAccent: 'project card.',
    subtitle:
      'Start free as a student explorer, or unlock Pro priority placement, unlimited invites, and card styles.',
    footerChips: ['Explorer Free', 'Plus Tier', 'Pro Builder', 'QRIS Instant'],
    footerNote: 'Campus Tiers & Boosts',
    detailCard: {
      header: 'CAMPUS TIERS & BOOSTS',
      title: 'Pro Builder & Card Studio',
      meta: 'Instant QRIS Activation',
      accentBadge: 'Pro Highlight',
      accentTone: 'amber',
      rows: [
        { label: 'Featured Board Priority', value: 'Included' },
        { label: 'Unlimited Squad Invites', value: 'Included' },
        { label: 'Custom Card Themes', value: 'Add-on Ready' },
      ],
      tags: ['Pro Tier', 'Project Boost', 'Card Themes'],
      cta: 'View Campus Plans ->',
    },
  },
  about: {
    topic: 'about',
    badge: 'HOW SKILLFORGE WORKS',
    headlineLines: ['From campus email', 'to shipped'],
    headlineAccent: 'student teams.',
    subtitle:
      'Verified university identity, transparent skill-gap scoring, and direct E2EE squad messaging in one console.',
    footerChips: ['Verify .ac.id', 'Skill Match', 'Ship Together'],
    footerNote: 'Campus Squad Assembly',
    detailCard: {
      header: '3-STEP WORKFLOW',
      title: 'Campus Squad Assembly',
      meta: 'Zero Spam · Student-Only',
      accentBadge: 'Verified',
      accentTone: 'emerald',
      rows: [
        { label: '01 · University Verification', value: '.ac.id / .edu' },
        { label: '02 · Transparent Match %', value: 'Matched vs Missing' },
        { label: '03 · Direct Coordination', value: 'E2EE & WhatsApp' },
      ],
      tags: ['Kepanitiaan', 'UKM Oprec', 'Lomba', 'MVPs'],
      cta: 'Start Building ->',
    },
  },
  login: {
    topic: 'login',
    badge: 'UNIVERSITY PORTAL',
    headlineLines: ['Sign in with your', 'university'],
    headlineAccent: 'Google account.',
    subtitle:
      'Campus-only verification (.ac.id & .edu) with smart email autofill suggestions you can accept or decline.',
    footerChips: ['Google OAuth', 'Email OTP', 'Auto-Detect Campus'],
    footerNote: 'Student-Only Access',
    detailCard: {
      header: 'CAMPUS GATE',
      title: 'Student-Only Access',
      meta: 'Instant Campus Detection',
      accentBadge: '.ac.id / .edu',
      accentTone: 'emerald',
      rows: [
        { label: 'Google University Login', value: 'Verified' },
        { label: 'Personal @gmail.com', value: 'Blocked' },
        { label: 'Profile Email Autofill', value: 'Optional' },
      ],
      tags: ['Google OAuth', 'Password', '6-Digit OTP'],
      cta: 'Enter SkillForge ->',
    },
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

function getAccentPalette(tone: OgDetailCard['accentTone']) {
  if (tone === 'emerald') {
    return {
      bg: '#dcfce7',
      border: 'rgba(22, 163, 74, 0.28)',
      text: '#15803d',
    };
  }
  if (tone === 'amber') {
    return {
      bg: '#fef3c7',
      border: 'rgba(180, 83, 9, 0.28)',
      text: '#b45309',
    };
  }
  return {
    bg: '#fbe7df',
    border: 'rgba(217, 72, 38, 0.30)',
    text: '#b93a1d',
  };
}

function SkillForgeKeystoneSvg() {
  return (
    <svg width="36" height="36" viewBox="0 0 32 32" fill="none">
      <path
        d="M6 4H18A1 1 0 0 1 19 5V9A1 1 0 0 1 18 10H11.5A1.5 1.5 0 0 0 10 11.5V18A1 1 0 0 1 9 19H5A1 1 0 0 1 4 18V6A2 2 0 0 1 6 4Z"
        fill="#1f1b16"
      />
      <path
        d="M26 28H14A1 1 0 0 1 13 27V23A1 1 0 0 1 14 22H20.5A1.5 1.5 0 0 0 22 20.5V14A1 1 0 0 1 23 13H27A1 1 0 0 1 28 14V26A2 2 0 0 1 26 28Z"
        fill="#1f1b16"
      />
      <rect x="13" y="13" width="6" height="6" rx="1.5" fill="#d94826" />
    </svg>
  );
}

interface OgShellProps {
  badge: string;
  headlineLines: string[];
  headlineAccent?: string;
  subtitle: string;
  primaryCta?: string;
  secondaryCta?: string;
  footerChips: string[];
  footerNote: string;
  roleCards?: OgRoleCardItem[];
  detailCard?: OgDetailCard;
  backdropDataUrl?: string;
}

function OgEditorialShell({
  badge,
  headlineLines,
  headlineAccent,
  subtitle,
  primaryCta,
  secondaryCta,
  footerChips,
  footerNote,
  roleCards,
  detailCard,
  backdropDataUrl,
}: OgShellProps) {
  const accentPalette = getAccentPalette(detailCard?.accentTone);
  const totalChars =
    headlineLines.join(' ').length + (headlineAccent ? headlineAccent.length + 1 : 0);
  const headlineFontSize = totalChars > 46 ? 44 : 50;

  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#f7f4ee',
        color: '#1f1b16',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
      }}
    >
      {/* Hero Campus Studio Backdrop (matches RevolvingHero.tsx) */}
      {backdropDataUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={backdropDataUrl}
          alt=""
          width={1200}
          height={630}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '1200px',
            height: '630px',
            objectFit: 'cover',
            objectPosition: 'right center',
          }}
        />
      ) : null}

      {/* Horizontal + Vertical Warm Paper Scrims */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1200px',
          height: '630px',
          backgroundImage: backdropDataUrl
            ? 'linear-gradient(90deg, #f7f4ee 0%, rgba(247,244,238,0.96) 44%, rgba(247,244,238,0.38) 100%)'
            : 'linear-gradient(135deg, #f7f4ee 0%, #f3efe7 60%, #efe9df 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1200px',
          height: '630px',
          backgroundImage:
            'linear-gradient(180deg, rgba(247,244,238,0.28) 0%, rgba(247,244,238,0) 34%, rgba(247,244,238,0.94) 100%)',
        }}
      />

      {/* Foreground Layout Container */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '40px 52px',
        }}
      >
        {/* Top Brand + Topic Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <SkillForgeKeystoneSvg />
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                fontSize: '28px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
              }}
            >
              <span style={{ color: '#1f1b16' }}>Skill</span>
              <span style={{ color: '#d94826' }}>Forge</span>
            </div>
            <div
              style={{
                marginLeft: '10px',
                padding: '6px 14px',
                borderRadius: '9999px',
                backgroundColor: '#fbe7df',
                border: '1px solid rgba(217, 72, 38, 0.28)',
                color: '#b93a1d',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.07em',
              }}
            >
              {badge}
            </div>
          </div>

          <div
            style={{
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(253, 251, 247, 0.85)',
              border: '1px solid rgba(31, 27, 22, 0.10)',
              fontSize: '14px',
              fontWeight: 600,
              color: '#5e554a',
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
            gap: '40px',
            width: '100%',
          }}
        >
          {/* Left Story Column */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              gap: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                fontFamily: 'Bricolage Grotesque, Plus Jakarta Sans, sans-serif',
                fontSize: `${headlineFontSize}px`,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                color: '#1f1b16',
              }}
            >
              {headlineLines.map((line, index) => {
                const isLast = index === headlineLines.length - 1;
                if (isLast && headlineAccent && line.length + headlineAccent.length <= 22) {
                  return (
                    <div
                      key={line}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <span>{line}</span>
                      <span style={{ color: '#d94826' }}>{headlineAccent}</span>
                    </div>
                  );
                }
                return <div key={line}>{line}</div>;
              })}
              {headlineAccent &&
              headlineLines[headlineLines.length - 1].length + headlineAccent.length > 22 ? (
                <div style={{ color: '#d94826' }}>{headlineAccent}</div>
              ) : null}
            </div>

            <div
              style={{
                fontSize: '19px',
                lineHeight: 1.45,
                fontWeight: 500,
                color: '#5e554a',
                maxWidth: '520px',
              }}
            >
              {subtitle}
            </div>

            {primaryCta ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  marginTop: '6px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '10px 18px',
                    borderRadius: '12px',
                    backgroundColor: '#d94826',
                    color: '#ffffff',
                    fontSize: '14px',
                    fontWeight: 700,
                  }}
                >
                  {primaryCta}
                </div>
                {secondaryCta ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '10px 16px',
                      borderRadius: '12px',
                      backgroundColor: 'rgba(253, 251, 247, 0.92)',
                      border: '1px solid rgba(31, 27, 22, 0.14)',
                      color: '#1f1b16',
                      fontSize: '14px',
                      fontWeight: 600,
                    }}
                  >
                    {secondaryCta}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Right Column: Live Stacked Role Cards OR Editorial Detail Card */}
          {roleCards && roleCards.length > 0 ? (
            <div
              style={{
                width: '470px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {roleCards.slice(0, 3).map((card, index) => (
                <div
                  key={`${card.roleTitle}-${index}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '9px',
                    padding: '16px 20px',
                    borderRadius: '16px',
                    backgroundColor: 'rgba(253, 251, 247, 0.95)',
                    border: '1px solid rgba(31, 27, 22, 0.10)',
                    boxShadow: '0 8px 24px rgba(31, 27, 22, 0.06)',
                  }}
                >
                  {/* Top Meta Row */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '8px',
                        backgroundColor: '#f3efe7',
                        border: '1px solid rgba(31, 27, 22, 0.09)',
                        color: '#5e554a',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      {card.category}
                    </span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: card.metaRightHighlight ? 700 : 500,
                        color: card.metaRightHighlight ? '#15803d' : '#7b7266',
                      }}
                    >
                      {card.metaRight}
                    </span>
                  </div>

                  {/* Role & Project Title */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: '6px',
                      fontSize: '16px',
                      lineHeight: 1.25,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: '#1f1b16' }}>
                      {truncateText(card.roleTitle, 24)}
                    </span>
                    <span style={{ color: '#7b7266', fontWeight: 400 }}>—</span>
                    <span style={{ fontWeight: 500, color: '#5e554a' }}>
                      {truncateText(card.projectTitle, 22)}
                    </span>
                  </div>

                  {/* Scope & Action Link */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <span style={{ fontWeight: 600, color: '#5e554a' }}>{card.scope}</span>
                    <span
                      style={{
                        fontWeight: 600,
                        color: index === 0 ? '#d94826' : '#7b7266',
                      }}
                    >
                      {card.ctaLabel || 'View role ->'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : detailCard ? (
            <div
              style={{
                width: '450px',
                display: 'flex',
                flexDirection: 'column',
                padding: '24px 26px',
                gap: '14px',
                borderRadius: '20px',
                backgroundColor: 'rgba(253, 251, 247, 0.96)',
                border: '1px solid rgba(31, 27, 22, 0.12)',
                boxShadow: '0 16px 36px rgba(31, 27, 22, 0.08)',
              }}
            >
              {/* Card Header Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    color: '#7b7266',
                  }}
                >
                  {detailCard.header}
                </span>
                <span
                  style={{
                    padding: '4px 11px',
                    borderRadius: '9999px',
                    backgroundColor: accentPalette.bg,
                    border: `1px solid ${accentPalette.border}`,
                    color: accentPalette.text,
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                >
                  {detailCard.accentBadge}
                </span>
              </div>

              {/* Card Title & Meta */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div
                  style={{
                    fontFamily: 'Bricolage Grotesque, Plus Jakarta Sans, sans-serif',
                    fontSize: '23px',
                    fontWeight: 700,
                    color: '#1f1b16',
                    lineHeight: 1.18,
                  }}
                >
                  {detailCard.title}
                </div>
                <div style={{ fontSize: '14px', color: '#5e554a', fontWeight: 500 }}>
                  {detailCard.meta}
                </div>
              </div>

              {/* Card Detail Rows */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '9px',
                  padding: '13px 15px',
                  borderRadius: '14px',
                  backgroundColor: '#f3efe7',
                  border: '1px solid rgba(31, 27, 22, 0.08)',
                }}
              >
                {detailCard.rows.slice(0, 3).map((row) => (
                  <div
                    key={row.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '14px',
                    }}
                  >
                    <span style={{ color: '#1f1b16', fontWeight: 600 }}>
                      {truncateText(row.label, 28)}
                    </span>
                    <span style={{ color: '#5e554a', fontWeight: 600, fontSize: '13px' }}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Skill / Topic Chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {detailCard.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '8px',
                      backgroundColor: '#efe9df',
                      border: '1px solid rgba(31, 27, 22, 0.09)',
                      color: '#1f1b16',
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
                  padding: '11px 14px',
                  borderRadius: '12px',
                  backgroundColor: '#d94826',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 700,
                }}
              >
                {detailCard.cta}
              </div>
            </div>
          ) : null}
        </div>

        {/* Bottom Chips Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(31, 27, 22, 0.10)',
            paddingTop: '16px',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {footerChips.slice(0, 6).map((chip) => (
              <span
                key={chip}
                style={{
                  padding: '5px 12px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(253, 251, 247, 0.88)',
                  border: '1px solid rgba(31, 27, 22, 0.10)',
                  color: '#5e554a',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {chip}
              </span>
            ))}
          </div>
          <span style={{ fontSize: '13px', color: '#5e554a', fontWeight: 600 }}>
            {footerNote}
          </span>
        </div>
      </div>
    </div>
  );
}

function splitHeadline(text: string): { lines: string[]; accent?: string } {
  const words = text.trim().split(/\s+/);
  if (words.length <= 3) {
    return { lines: [words.join(' ')] };
  }
  const mid = Math.ceil(words.length / 2);
  const first = words.slice(0, mid).join(' ');
  const rest = words.slice(mid);
  const accent = rest.pop();
  const second = rest.join(' ');
  return {
    lines: second ? [first, second] : [first],
    accent,
  };
}

export function renderStaticOgTemplate(topic: StaticOgTopic, backdropDataUrl?: string) {
  const preset = STATIC_OG_PRESETS[topic] ?? STATIC_OG_PRESETS.home;
  return (
    <OgEditorialShell
      badge={preset.badge}
      headlineLines={preset.headlineLines}
      headlineAccent={preset.headlineAccent}
      subtitle={preset.subtitle}
      primaryCta={preset.primaryCta}
      secondaryCta={preset.secondaryCta}
      footerChips={preset.footerChips}
      footerNote={preset.footerNote}
      roleCards={preset.roleCards}
      detailCard={preset.detailCard}
      backdropDataUrl={backdropDataUrl}
    />
  );
}

export function renderProjectOgTemplate(
  project: DynamicProjectOgData,
  backdropDataUrl?: string
) {
  const openRoles = project.roles.filter((r) => r.status === 'Open');
  const allSkills = Array.from(new Set(project.roles.flatMap((r) => r.skills))).slice(0, 4);
  const roleRows = (openRoles.length > 0 ? openRoles : project.roles)
    .slice(0, 3)
    .map((r) => ({
      label: r.roleTitle,
      value: r.status,
    }));

  if (roleRows.length === 0) {
    roleRows.push({
      label: 'General Contributors',
      value: project.status,
    });
  }

  const footerChips = [
    project.universityShort,
    project.category,
    project.isCrossCampus ? 'Cross-Campus Open' : 'Campus Scoped',
    `${openRoles.length} Open Role${openRoles.length === 1 ? '' : 's'}`,
  ];

  const headline = splitHeadline(truncateText(project.title, 54));

  return (
    <OgEditorialShell
      badge={project.isPro ? 'PRO FEATURED OPPORTUNITY' : 'CAMPUS RECRUITMENT'}
      headlineLines={headline.lines}
      headlineAccent={headline.accent}
      subtitle={truncateText(project.description, 128)}
      footerChips={footerChips}
      footerNote="Apply via SkillForge"
      detailCard={{
        header: `${project.universityShort} · ${project.category.toUpperCase()}`,
        title: truncateText(project.title, 34),
        meta: project.universityName,
        accentBadge: project.status === 'Open' ? `${openRoles.length} Open` : 'Closed',
        accentTone: project.status === 'Open' ? 'emerald' : 'terracotta',
        rows: roleRows,
        tags: allSkills.length > 0 ? allSkills : [project.category, project.universityShort],
        cta: 'View Roles & Apply ->',
      }}
      backdropDataUrl={backdropDataUrl}
    />
  );
}

export function renderProfileOgTemplate(
  profile: DynamicProfileOgData,
  backdropDataUrl?: string
) {
  const rows: Array<{ label: string; value: string }> = [
    {
      label: profile.major || 'University Student',
      value: `Class of ${profile.cohortYear}`,
    },
    {
      label: 'Campus Affiliation',
      value: `${profile.universityShort} Verified`,
    },
    {
      label: profile.vouchCount > 0 ? `${profile.vouchCount} Peer Vouches` : 'Squad Status',
      value: profile.isAvailable ? 'Available' : 'In Team',
    },
  ];

  return (
    <OgEditorialShell
      badge="VERIFIED STUDENT BUILDER"
      headlineLines={[truncateText(profile.fullName, 36)]}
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
      footerNote="Verified Campus Profile"
      detailCard={{
        header: 'STUDENT PROFILE',
        title: truncateText(profile.fullName, 30),
        meta: profile.universityName,
        accentBadge: profile.trustScore
          ? `${profile.trustScore.toFixed(1)} Trust`
          : profile.universityShort,
        accentTone: profile.isAvailable ? 'emerald' : 'amber',
        rows,
        tags:
          profile.skills.length > 0
            ? profile.skills.slice(0, 4)
            : ['Campus Builder', profile.universityShort],
        cta: 'View Profile & Invite ->',
      }}
      backdropDataUrl={backdropDataUrl}
    />
  );
}
