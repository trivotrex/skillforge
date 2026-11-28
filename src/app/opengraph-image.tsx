import { ImageResponse } from 'next/og';

export const alt = 'SkillForge — Campus Project & Squad Matching';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#121316',
          color: '#F4F4F5',
          padding: '68px 76px',
          fontFamily: 'sans-serif',
          border: '1px solid #27272A',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: '#FF5E3A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                fontWeight: 700,
                color: '#FFFFFF',
              }}
            >
              SF
            </div>
            <span
              style={{
                fontSize: '28px',
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: '#F4F4F5',
              }}
            >
              SkillForge
            </span>
          </div>
          <span
            style={{
              fontSize: '18px',
              color: '#A1A1AA',
              letterSpacing: '0.02em',
            }}
          >
            skillforge.my.id
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '940px' }}>
          <div
            style={{
              fontSize: '58px',
              fontWeight: 600,
              lineHeight: 1.12,
              letterSpacing: '-0.03em',
              color: '#FAFAFA',
            }}
          >
            Campus project and squad matching for university students.
          </div>
          <div
            style={{
              fontSize: '26px',
              lineHeight: 1.4,
              color: '#A1A1AA',
            }}
          >
            Find verified teammates for hackathons, capstone research, and student-led ventures.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '32px',
            borderTop: '1px solid #27272A',
            paddingTop: '24px',
            fontSize: '18px',
            color: '#D4D4D8',
          }}
        >
          <span>Verified Campus Profiles</span>
          <span style={{ color: '#52525B' }}>·</span>
          <span>Role-Based Matching</span>
          <span style={{ color: '#52525B' }}>·</span>
          <span>Direct Squad Messaging</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
