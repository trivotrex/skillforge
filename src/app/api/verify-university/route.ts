import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyUniversityLive, PRESEEDED_UNIVERSITIES, isDisposableEmail } from '@/lib/universities';

export const runtime = 'nodejs';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tcahgsqthimjpqwiyjan.supabase.co';
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  'sb_secret_DpmlbYD1p3500nw3yMohaQ_8G0vxila';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const domain = (searchParams.get('domain') || '').trim().toLowerCase();
    const name = (searchParams.get('name') || '').trim();

    if (!domain && !name) {
      return NextResponse.json(
        {
          isReal: false,
          institutionName: 'Unknown',
          domain: '',
          confidence: 'unverified_commercial',
          message: 'Please enter your institution name or campus email domain.',
        },
        { status: 400 }
      );
    }

    // Explicitly block disposable email providers
    if (domain && isDisposableEmail(domain)) {
      return NextResponse.json(
        {
          isReal: false,
          institutionName: 'Blocked Disposable Email Provider',
          domain,
          confidence: 'unverified_commercial',
          message: 'Disposable email providers (e.g., guerrillamail.com, sharklasers.com) are strictly prohibited on SkillForge. Please use your academic email.',
        },
        { status: 400 }
      );
    }

    // 1. Run live verification heuristic & directory lookup
    const result = await verifyUniversityLive(domain, name);

    // 2. If valid institution, generate normalized University entity and ensure it's registered in DB
    let universityEntity = null;

    if (result.isReal) {
      // Find if already preseeded
      const existing = PRESEEDED_UNIVERSITIES.find((u) =>
        u.domains.some((d) => result.domain === d || result.domain.endsWith(`.${d}`))
      );

      if (existing) {
        universityEntity = existing;
      } else {
        const cleanSlug = result.domain.replace(/[^a-z0-9]/gi, '-');
        const short = (result.institutionName.split(' ')[0] || 'UNIV').slice(0, 10).toUpperCase();
        universityEntity = {
          id: `univ-${cleanSlug}`,
          name: result.institutionName,
          short_name: short,
          domains: [result.domain],
          city: result.country || 'Global / International',
          badge_color: 'bg-indigo-600 text-white border-indigo-700',
        };

        // Upsert into Supabase database using service role so foreign keys pass
        if (supabaseUrl && supabaseServiceKey) {
          try {
            const admin = createClient(supabaseUrl, supabaseServiceKey);
            await admin.from('universities').upsert(universityEntity);
          } catch (dbErr) {
            console.warn('Failed to upsert custom university in DB:', dbErr);
          }
        }
      }
    } else {
      // Fallback entity for independent / community students
      universityEntity = {
        id: 'univ-other',
        name: name || 'Independent / Community Campus',
        short_name: 'Independent',
        domains: domain ? [domain] : ['independent.edu'],
        city: 'Global',
        badge_color: 'bg-slate-700 text-white border-slate-600',
      };
    }

    return NextResponse.json({
      ...result,
      university: universityEntity,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        isReal: false,
        institutionName: 'Verification Error',
        domain: '',
        confidence: 'unverified_commercial',
        message: error?.message || 'Error occurred while verifying university.',
      },
      { status: 500 }
    );
  }
}
