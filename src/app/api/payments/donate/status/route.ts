import { NextResponse } from 'next/server';
import {
  BAYARGG_CHECK_PAYMENT_URL,
  bayarGgStatus,
  type BayarGgWebhookPayload,
} from '@/lib/payments';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const invoice = searchParams.get('invoice')?.trim();

    if (!invoice) {
      return NextResponse.json({ error: 'invoice is required.' }, { status: 400 });
    }

    const apiKey = process.env.BAYARGG_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'BAYAR GG API key is not configured.' },
        { status: 503 }
      );
    }

    const bayarGgResponse = await fetch(
      `${BAYARGG_CHECK_PAYMENT_URL}?invoice=${encodeURIComponent(invoice)}`,
      {
        headers: {
          'X-API-Key': apiKey,
          Accept: 'application/json',
        },
        cache: 'no-store',
      }
    );

    if (!bayarGgResponse.ok) {
      return NextResponse.json(
        { error: 'Could not check donation status yet.' },
        { status: 502 }
      );
    }

    const raw = (await bayarGgResponse.json().catch(() => null)) as
      | BayarGgWebhookPayload
      | null;

    if (!raw) {
      return NextResponse.json({ status: 'pending' });
    }

    const payload = (
      typeof raw.data === 'object' && raw.data !== null
        ? { ...(raw.data as Record<string, unknown>), ...raw }
        : raw
    ) as BayarGgWebhookPayload;

    return NextResponse.json({ status: bayarGgStatus(payload) });
  } catch (error) {
    console.error('Donate status error:', error);
    return NextResponse.json(
      { error: 'Could not check donation status.' },
      { status: 500 }
    );
  }
}
