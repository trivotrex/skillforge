import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabaseAdmin';

export const runtime = 'nodejs';

interface SupportBody {
  name?: string;
  email?: string;
  university?: string;
  category?: string;
  subject?: string;
  message?: string;
  website?: string; // Honeypot
}

const SUPPORT_RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const SUPPORT_RATE_LIMIT_MAX = 5;
const supportRateStore = new Map<string, number[]>();

function checkSupportRateLimit(key: string): boolean {
  const now = Date.now();
  const cutoff = now - SUPPORT_RATE_LIMIT_WINDOW_MS;
  const existing = (supportRateStore.get(key) || []).filter((ts) => ts > cutoff);
  if (existing.length >= SUPPORT_RATE_LIMIT_MAX) {
    supportRateStore.set(key, existing);
    return false;
  }
  existing.push(now);
  supportRateStore.set(key, existing);
  return true;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as SupportBody | null;
    if (!body) {
      return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
    }

    // Silent honeypot rejection for automated bots
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        ticketCode: `SF-TKT-${Date.now().toString(36).toUpperCase()}`,
        saved: false,
        emailed: false,
      });
    }

    const name = (body.name || '').trim().slice(0, 120);
    const email = (body.email || '').trim().toLowerCase().slice(0, 160);
    const university = (body.university || '').trim().slice(0, 160);
    const category = (body.category || 'General').trim().slice(0, 80);
    const subject = (body.subject || '').trim().slice(0, 200);
    const message = (body.message || '').trim().slice(0, 4000);

    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!subject || subject.length < 3) {
      return NextResponse.json({ error: 'Please enter a short subject.' }, { status: 400 });
    }
    if (!message || message.length < 10) {
      return NextResponse.json(
        { error: 'Please provide at least 10 characters of detail.' },
        { status: 400 }
      );
    }

    const forwardedFor = request.headers.get('x-forwarded-for') || '';
    const clientIp = forwardedFor.split(',')[0]?.trim() || 'unknown';
    if (!checkSupportRateLimit(`${clientIp}:${email}`)) {
      return NextResponse.json(
        { error: 'Too many support requests submitted recently. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    const auth = await getRequestUser(request).catch(() => null);
    const ticketCode = `SF-TKT-${Date.now().toString(36).toUpperCase()}`;

    let saved = false;
    if (isSupabaseAdminConfigured()) {
      try {
        const admin = getSupabaseAdmin();
        const { error: insertErr } = await admin.from('support_tickets').insert({
          ticket_code: ticketCode,
          user_id: auth?.user?.id ?? null,
          name,
          email,
          university: university || null,
          category,
          subject,
          message,
          status: 'open',
        });
        if (!insertErr) {
          saved = true;
        } else {
          console.warn('Could not persist support ticket:', insertErr.message);
        }
      } catch (dbErr) {
        console.warn('Support ticket persistence skipped:', dbErr);
      }
    }

    let emailed = false;
    const resendApiKey = process.env.RESEND_API_KEY;
    const inboxEmail = (process.env.SUPPORT_INBOX_EMAIL || 'na.bonafena@gmail.com').trim();

    if (resendApiKey) {
      const safeCode = escapeHtml(ticketCode);
      const safeName = escapeHtml(name);
      const safeEmail = escapeHtml(email);
      const safeUniversity = escapeHtml(university || 'Not specified');
      const safeCategory = escapeHtml(category);
      const safeSubject = escapeHtml(subject);
      const safeMessage = escapeHtml(message).replace(/\n/g, '<br/>');

      const html = `
<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;background:#0b0c14;color:#f4f4f8;padding:24px;margin:0">
  <div style="max-width:600px;margin:0 auto;background:#131624;border:1px solid rgba(156,163,194,.2);border-radius:18px;overflow:hidden">
    <div style="padding:18px 24px;background:#10121e;border-bottom:1px solid rgba(156,163,194,.2)">
      <div style="font-size:12px;color:#38bdf8;font-weight:bold">SkillForge Support Ticket · ${safeCode}</div>
      <h2 style="margin:6px 0 0;font-size:18px;color:#ffffff">${safeSubject}</h2>
    </div>
    <div style="padding:24px;font-size:13px;line-height:1.6">
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
        <tr><td style="padding:4px 0;color:#9ca3c2;width:120px">From</td><td style="padding:4px 0;color:#fff">${safeName} (${safeEmail})</td></tr>
        <tr><td style="padding:4px 0;color:#9ca3c2">Category</td><td style="padding:4px 0;color:#fff">${safeCategory}</td></tr>
        <tr><td style="padding:4px 0;color:#9ca3c2">University</td><td style="padding:4px 0;color:#fff">${safeUniversity}</td></tr>
      </table>
      <div style="padding:14px 16px;border-radius:12px;background:#0b0c14;border:1px solid rgba(156,163,194,.16);color:#e2e8f0">
        ${safeMessage}
      </div>
    </div>
  </div>
</body>
</html>`;

      try {
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'SkillForge Support <noreply@skillforge.my.id>',
            to: [inboxEmail],
            reply_to: email,
            subject: `[${ticketCode}] [${category.replace(/[\r\n]/g, ' ')}] ${subject.replace(/[\r\n]/g, ' ')}`,
            html,
          }),
        });
        emailed = resendRes.ok;
        if (!resendRes.ok) {
          console.error('Support email delivery failed:', resendRes.status, await resendRes.text());
        }
      } catch (emailErr) {
        console.error('Support email dispatch error:', emailErr);
      }
    }

    if (!saved && !emailed && resendApiKey) {
      return NextResponse.json(
        { error: 'Unable to dispatch your support ticket right now. Please email us directly.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      ticketCode,
      saved,
      emailed,
    });
  } catch (err) {
    console.error('Support route error:', err);
    return NextResponse.json(
      { error: 'Could not submit your inquiry. Please try again.' },
      { status: 500 }
    );
  }
}
