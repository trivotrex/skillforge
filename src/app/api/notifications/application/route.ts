import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { CANONICAL_SITE_URL } from '@/lib/seo';

export const runtime = 'nodejs';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface NotificationRequestBody {
  type?: 'application_submitted' | 'status_updated';
  applicationId?: string;
  skillMatchScore?: number;
}

export async function POST(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: 'Authentication required.' },
        { status: 401 }
      );
    }

    const body = (await request.json().catch(() => null)) as NotificationRequestBody | null;
    const type = body?.type;
    const applicationId = typeof body?.applicationId === 'string' ? body.applicationId.trim() : '';

    if (!type || (type !== 'application_submitted' && type !== 'status_updated')) {
      return NextResponse.json(
        { success: false, error: 'Unsupported notification type.' },
        { status: 400 }
      );
    }

    if (!applicationId) {
      return NextResponse.json(
        { success: false, error: 'applicationId is required.' },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data: application, error: appErr } = await admin
      .from('applications')
      .select(
        'id, role_id, applicant_id, message, status, role:roles_needed(id, role_title, project:organizations_or_projects(id, title, creator_id))'
      )
      .eq('id', applicationId)
      .maybeSingle();

    if (appErr || !application) {
      return NextResponse.json(
        { success: false, error: 'Application not found.' },
        { status: 404 }
      );
    }

    const roleObj = Array.isArray(application.role) ? application.role[0] : application.role;
    const projectObj = Array.isArray(roleObj?.project) ? roleObj.project[0] : roleObj?.project;

    if (!roleObj || !projectObj) {
      return NextResponse.json(
        { success: false, error: 'Associated role or project not found.' },
        { status: 404 }
      );
    }

    const apiKey = process.env.RESEND_API_KEY;
    const verifiedSender = 'SkillForge Campus <noreply@skillforge.my.id>';
    const dashboardUrl = `${CANONICAL_SITE_URL}/dashboard`;

    let to = '';
    let subject = '';
    let html = '';

    if (type === 'application_submitted') {
      if (!auth.isAdmin && application.applicant_id !== auth.user.id) {
        return NextResponse.json(
          { success: false, error: 'Forbidden.' },
          { status: 403 }
        );
      }

      const [{ data: creatorProfile }, { data: applicantProfile }, creatorAuth] = await Promise.all([
        admin
          .from('profiles')
          .select('id, full_name, college_email, notification_preferences')
          .eq('id', projectObj.creator_id)
          .maybeSingle(),
        admin
          .from('profiles')
          .select('id, full_name, major, university:universities(name, short_name)')
          .eq('id', application.applicant_id)
          .maybeSingle(),
        admin.auth.admin.getUserById(projectObj.creator_id),
      ]);

      const creatorPrefs = (creatorProfile?.notification_preferences ?? null) as {
        email_shortlist?: boolean;
      } | null;
      if (creatorPrefs?.email_shortlist === false) {
        return NextResponse.json({
          success: true,
          delivered: false,
          skipped: 'recipient_preference',
        });
      }

      to = creatorProfile?.college_email || creatorAuth.data?.user?.email || '';
      if (!to) {
        return NextResponse.json(
          { success: false, error: 'Recipient email is unavailable.' },
          { status: 400 }
        );
      }

      const rawUni = applicantProfile?.university as unknown as
        | { name?: string }
        | Array<{ name?: string }>
        | null
        | undefined;
      const applicantUni = Array.isArray(rawUni) ? rawUni[0]?.name : rawUni?.name;

      const safeCreatorName = escapeHtml(creatorProfile?.full_name || 'Project Lead');
      const safeApplicantName = escapeHtml(applicantProfile?.full_name || 'Student');
      const safeApplicantUniv = escapeHtml(applicantUni || 'Campus Member');
      const safeApplicantMajor = escapeHtml(applicantProfile?.major || 'Undergraduate');
      const safeRoleTitle = escapeHtml(roleObj.role_title || 'Project Role');
      const safeProjectTitle = escapeHtml(projectObj.title || 'Campus Project');
      const rawPreview = (application.message || '').trim().slice(0, 150);
      const safePitchPreview = rawPreview ? escapeHtml(rawPreview) : '';
      const rawScore =
        typeof body?.skillMatchScore === 'number' && Number.isFinite(body.skillMatchScore)
          ? Math.max(0, Math.min(100, Math.round(body.skillMatchScore)))
          : null;

      subject = `[SkillForge] New Applicant: ${(applicantProfile?.full_name || 'Student').replace(/[\r\n]/g, ' ')} applied for ${(roleObj.role_title || 'Project Role').replace(/[\r\n]/g, ' ')}`;

      html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>New Applicant</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0a0f1d; color: #f1f5f9; padding: 24px; margin: 0;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #0f172a; border: 1px solid #1e2d4a; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
    <div style="background-color: #0c1427; padding: 20px 24px; border-bottom: 1px solid #1e2d4a; display: flex; align-items: center;">
      <h2 style="margin: 0; font-size: 18px; color: #38bdf8; font-weight: 800;">SkillForge</h2>
    </div>
    <div style="padding: 24px;">
      <div style="display: inline-block; background-color: rgba(56, 189, 248, 0.1); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 20px; padding: 4px 12px; font-size: 11px; font-weight: 600; margin-bottom: 16px;">
        New Candidate Application
      </div>
      <h1 style="font-size: 20px; margin: 0 0 12px 0; color: #ffffff;">Hello ${safeCreatorName},</h1>
      <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 20px 0;">
        <strong style="color: #ffffff;">${safeApplicantName}</strong> has just submitted an application for the <strong style="color: #38bdf8;">${safeRoleTitle}</strong> position on your campus project <strong style="color: #ffffff;">&ldquo;${safeProjectTitle}&rdquo;</strong>.
      </p>

      <div style="background-color: #0c1427; border: 1px solid #1e2d4a; border-radius: 14px; padding: 16px; margin-bottom: 20px;">
        <div style="font-size: 12px; color: #64748b; margin-bottom: 4px;">Candidate Overview</div>
        <div style="font-size: 15px; font-weight: bold; color: #ffffff; margin-bottom: 2px;">${safeApplicantName}</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 8px;">${safeApplicantMajor} • ${safeApplicantUniv}</div>
        ${
          rawScore !== null
            ? `<div style="display: inline-block; background-color: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 8px; padding: 2px 8px; font-size: 12px; font-weight: bold;">
          Skill Match: ${rawScore}%
        </div>`
            : ''
        }
      </div>

      ${
        safePitchPreview
          ? `<div style="background-color: #0c1427; border-left: 3px solid #38bdf8; border-radius: 0 10px 10px 0; padding: 12px 16px; margin-bottom: 24px;">
        <div style="font-size: 11px; font-weight: 600; color: #38bdf8; margin-bottom: 4px;">Pitch preview</div>
        <div style="font-size: 13px; color: #cbd5e1; line-height: 1.5;">&ldquo;${safePitchPreview}&rdquo;</div>
      </div>`
          : ''
      }

      <div style="text-align: center; margin: 28px 0 12px 0;">
        <a href="${dashboardUrl}" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; padding: 12px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(37,99,235,0.4);">
          Review Candidate on Dashboard &rarr;
        </a>
      </div>
    </div>
    <div style="background-color: #080d1a; padding: 16px 24px; border-top: 1px solid #1e2d4a; font-size: 11px; color: #475569; text-align: center;">
      SkillForge Campus Network • Safe Student Recruitment
    </div>
  </div>
</body>
</html>`;
    } else {
      if (!auth.isAdmin && projectObj.creator_id !== auth.user.id) {
        return NextResponse.json(
          { success: false, error: 'Forbidden.' },
          { status: 403 }
        );
      }

      const [{ data: applicantProfile }, { data: creatorProfile }, applicantAuth] = await Promise.all([
        admin
          .from('profiles')
          .select('id, full_name, college_email, notification_preferences')
          .eq('id', application.applicant_id)
          .maybeSingle(),
        admin
          .from('profiles')
          .select('id, full_name')
          .eq('id', projectObj.creator_id)
          .maybeSingle(),
        admin.auth.admin.getUserById(application.applicant_id),
      ]);

      const applicantPrefs = (applicantProfile?.notification_preferences ?? null) as {
        email_shortlist?: boolean;
      } | null;
      if (applicantPrefs?.email_shortlist === false) {
        return NextResponse.json({
          success: true,
          delivered: false,
          skipped: 'recipient_preference',
        });
      }

      to = applicantProfile?.college_email || applicantAuth.data?.user?.email || '';
      if (!to) {
        return NextResponse.json(
          { success: false, error: 'Applicant email is unavailable.' },
          { status: 400 }
        );
      }

      const status = application.status || 'Pending';
      const safeApplicantName = escapeHtml(applicantProfile?.full_name || 'Student');
      const safeRoleTitle = escapeHtml(roleObj.role_title || 'Project Role');
      const safeProjectTitle = escapeHtml(projectObj.title || 'Campus Project');
      const safeProjectLead = escapeHtml(creatorProfile?.full_name || 'Project Lead');
      const safeStatus = escapeHtml(status);

      const isAccepted = status === 'Accepted';
      const isShortlisted = status === 'Shortlisted' || status === 'Interviewing';
      const statusColor = isAccepted ? '#10b981' : isShortlisted ? '#38bdf8' : '#64748b';

      subject = `[SkillForge] Update on your application for ${(roleObj.role_title || 'Project Role').replace(/[\r\n]/g, ' ')} (${status})`;

      html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Application Status Update</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0a0f1d; color: #f1f5f9; padding: 24px; margin: 0;">
  <div style="max-width: 560px; margin: 0 auto; background-color: #0f172a; border: 1px solid #1e2d4a; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
    <div style="background-color: #0c1427; padding: 20px 24px; border-bottom: 1px solid #1e2d4a;">
      <h2 style="margin: 0; font-size: 18px; color: #38bdf8; font-weight: 800;">SkillForge</h2>
    </div>
    <div style="padding: 24px;">
      <div style="display: inline-block; background-color: rgba(255,255,255,0.06); color: ${statusColor}; border: 1px solid ${statusColor}; border-radius: 20px; padding: 4px 12px; font-size: 11px; font-weight: 600; margin-bottom: 16px;">
        Status: ${safeStatus}
      </div>
      <h1 style="font-size: 20px; margin: 0 0 12px 0; color: #ffffff;">Hello ${safeApplicantName},</h1>
      <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 20px 0;">
        The project leader for <strong style="color: #ffffff;">&ldquo;${safeProjectTitle}&rdquo;</strong> has updated your application status for the <strong style="color: #38bdf8;">${safeRoleTitle}</strong> position.
      </p>

      <div style="background-color: #0c1427; border: 1px solid #1e2d4a; border-radius: 14px; padding: 18px; margin-bottom: 24px;">
        <div style="font-size: 16px; font-weight: 600; color: ${statusColor}; margin-bottom: 6px;">
          ${isAccepted ? 'You have been accepted.' : isShortlisted ? 'You have been shortlisted.' : 'Application update'}
        </div>
        <p style="font-size: 13px; color: #cbd5e1; line-height: 1.5; margin: 0;">
          ${
            isAccepted
              ? `Lead ${safeProjectLead} has accepted your pitch. You can now use the direct in-app messaging thread or WhatsApp on your dashboard to coordinate.`
              : isShortlisted
                ? `Your pitch note caught the attention of the committee. You are in the active review selection for this role.`
                : `Thank you for your interest and effort. While this role is not moving forward, new projects and opportunities are posted daily on SkillForge.`
          }
        </p>
      </div>

      <div style="text-align: center; margin: 28px 0 12px 0;">
        <a href="${dashboardUrl}" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; padding: 12px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(37,99,235,0.4);">
          View Details on Dashboard &rarr;
        </a>
      </div>
    </div>
    <div style="background-color: #080d1a; padding: 16px 24px; border-top: 1px solid #1e2d4a; font-size: 11px; color: #475569; text-align: center;">
      SkillForge Campus Network • Safe Student Recruitment
    </div>
  </div>
</body>
</html>`;
    }

    if (!apiKey) {
      return NextResponse.json({
        success: true,
        delivered: false,
        mock: true,
        message: 'Email notification skipped (RESEND_API_KEY not configured).',
      });
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: verifiedSender,
        to: [to],
        subject,
        html,
      }),
    });

    if (!resendRes.ok) {
      const errBody = await resendRes.text();
      console.error('[RESEND API ERROR]', resendRes.status, errBody);
      return NextResponse.json({ success: false, error: 'Email delivery failed.' }, { status: resendRes.status });
    }

    const resendData = (await resendRes.json()) as { id?: string };
    return NextResponse.json({ success: true, delivered: true, id: resendData.id });
  } catch (error) {
    console.error('Error dispatching notification:', error);
    return NextResponse.json(
      { success: false, error: 'Internal notification error.' },
      { status: 500 }
    );
  }
}
