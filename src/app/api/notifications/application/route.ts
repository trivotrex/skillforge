import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type } = body;

    const apiKey = process.env.RESEND_API_KEY;
    const verifiedSender = 'SkillForge Campus <noreply@skillforge.my.id>';

    let to = '';
    let subject = '';
    let html = '';

    if (type === 'application_submitted') {
      const {
        creatorEmail,
        creatorName,
        applicantName,
        applicantUniversity,
        applicantMajor,
        roleTitle,
        projectTitle,
        skillMatchScore,
        pitchPreview,
      } = body;

      if (!creatorEmail) {
        return NextResponse.json({ success: false, error: 'creatorEmail is required' }, { status: 400 });
      }

      to = creatorEmail;
      subject = `[SkillForge] New Applicant: ${applicantName || 'Student'} applied for ${roleTitle}`;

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
      <div style="display: inline-block; background-color: rgba(56, 189, 248, 0.1); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 20px; padding: 4px 12px; font-size: 11px; font-weight: bold; text-transform: uppercase; margin-bottom: 16px;">
        New Candidate Application
      </div>
      <h1 style="font-size: 20px; margin: 0 0 12px 0; color: #ffffff;">Hello ${creatorName || 'Project Lead'},</h1>
      <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 20px 0;">
        <strong style="color: #ffffff;">${applicantName || 'A candidate'}</strong> has just submitted an application for the <strong style="color: #38bdf8;">${roleTitle}</strong> position on your campus project <strong style="color: #ffffff;">&ldquo;${projectTitle}&rdquo;</strong>.
      </p>

      <div style="background-color: #0c1427; border: 1px solid #1e2d4a; border-radius: 14px; padding: 16px; margin-bottom: 20px;">
        <div style="font-size: 12px; color: #64748b; margin-bottom: 4px;">Candidate Overview</div>
        <div style="font-size: 15px; font-weight: bold; color: #ffffff; margin-bottom: 2px;">${applicantName || 'Student'}</div>
        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 8px;">${applicantMajor || 'Undergraduate'} • ${applicantUniversity || 'Campus Member'}</div>
        ${skillMatchScore !== undefined ? `
        <div style="display: inline-block; background-color: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 8px; padding: 2px 8px; font-size: 12px; font-weight: bold;">
          Skill Match: ${skillMatchScore}%
        </div>` : ''}
      </div>

      ${pitchPreview ? `
      <div style="background-color: #0c1427; border-left: 3px solid #38bdf8; border-radius: 0 10px 10px 0; padding: 12px 16px; margin-bottom: 24px;">
        <div style="font-size: 11px; font-weight: bold; color: #38bdf8; text-transform: uppercase; margin-bottom: 4px;">Pitch Preview</div>
        <div style="font-size: 13px; color: #cbd5e1; font-style: italic; line-height: 1.5;">&ldquo;${pitchPreview}&rdquo;</div>
      </div>` : ''}

      <div style="text-align: center; margin: 28px 0 12px 0;">
        <a href="https://skillforge.my.id/dashboard" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; padding: 12px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(37,99,235,0.4);">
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
    } else if (type === 'status_updated') {
      const {
        applicantEmail,
        applicantName,
        roleTitle,
        projectTitle,
        status,
        projectLeadName,
      } = body;

      if (!applicantEmail) {
        return NextResponse.json({ success: false, error: 'applicantEmail is required' }, { status: 400 });
      }

      to = applicantEmail;
      subject = `[SkillForge] Update on your application for ${roleTitle} (${status})`;

      const isAccepted = status === 'Accepted';
      const isShortlisted = status === 'Shortlisted';
      const statusColor = isAccepted ? '#10b981' : isShortlisted ? '#38bdf8' : '#64748b';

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
      <div style="display: inline-block; background-color: rgba(255,255,255,0.06); color: ${statusColor}; border: 1px solid ${statusColor}; border-radius: 20px; padding: 4px 12px; font-size: 11px; font-weight: bold; text-transform: uppercase; margin-bottom: 16px;">
        Status: ${status}
      </div>
      <h1 style="font-size: 20px; margin: 0 0 12px 0; color: #ffffff;">Hello ${applicantName || 'Student'},</h1>
      <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 20px 0;">
        The project leader for <strong style="color: #ffffff;">&ldquo;${projectTitle}&rdquo;</strong> has updated your application status for the <strong style="color: #38bdf8;">${roleTitle}</strong> position.
      </p>

      <div style="background-color: #0c1427; border: 1px solid #1e2d4a; border-radius: 14px; padding: 18px; margin-bottom: 24px;">
        <div style="font-size: 16px; font-weight: bold; color: ${statusColor}; margin-bottom: 6px;">
          ${isAccepted ? '🎉 Congratulations! You have been accepted.' : isShortlisted ? '⭐ You have been Shortlisted!' : 'Application Update'}
        </div>
        <p style="font-size: 13px; color: #cbd5e1; line-height: 1.5; margin: 0;">
          ${isAccepted 
            ? `Lead ${projectLeadName || 'Creator'} has accepted your pitch. You can now use the direct in-app messaging thread or WhatsApp on your dashboard to coordinate!`
            : isShortlisted
            ? `Your pitch note caught the attention of the committee. You are in the top selection for this role!`
            : `Thank you for your interest and effort. While this role is not moving forward, new projects and opportunities are posted daily on SkillForge.`
          }
        </p>
      </div>

      <div style="text-align: center; margin: 28px 0 12px 0;">
        <a href="https://skillforge.my.id/dashboard" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; padding: 12px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(37,99,235,0.4);">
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
    } else {
      return NextResponse.json({ success: false, error: 'Unsupported notification type' }, { status: 400 });
    }

    // Deliver via Resend
    if (!apiKey) {
      console.log('[NOTIFICATION MOCK RESEND] No RESEND_API_KEY detected. Mock delivery to:', to, subject);
      return NextResponse.json({
        success: true,
        delivered: false,
        mock: true,
        message: 'Email notification logged in mock mode (RESEND_API_KEY not configured).',
      });
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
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
      return NextResponse.json({ success: false, error: errBody }, { status: resendRes.status });
    }

    const resendData = await resendRes.json();
    return NextResponse.json({ success: true, delivered: true, id: resendData.id });
  } catch (error: any) {
    console.error('Error dispatching notification:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Internal error' }, { status: 500 });
  }
}
