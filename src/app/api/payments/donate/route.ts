import { NextResponse } from 'next/server';
import { BAYARGG_CREATE_PAYMENT_URL } from '@/lib/payments';

export const runtime = 'nodejs';

interface DonateBody {
  amountIdr?: number | string;
  note?: string;
}

type BayarGgRecord = Record<string, unknown>;

const MIN_DONATION_IDR = 1000;
const MAX_DONATION_IDR = 10_000_000;

function pickString(source: BayarGgRecord, keys: string[]): string | null {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function pickNumber(source: BayarGgRecord, keys: string[]): number | null {
  for (const key of keys) {
    const value = source[key];
    const parsed = typeof value === 'string' ? Number(value) : value;
    if (typeof parsed === 'number' && Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed);
    }
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as DonateBody | null;
    const rawAmount =
      typeof body?.amountIdr === 'string'
        ? Number(body.amountIdr.replace(/[^\d]/g, ''))
        : Number(body?.amountIdr);

    if (!Number.isFinite(rawAmount) || Math.floor(rawAmount) !== rawAmount) {
      return NextResponse.json(
        { error: 'Please enter a valid whole Rupiah amount.' },
        { status: 400 }
      );
    }

    const amountIdr = Math.round(rawAmount);
    if (amountIdr < MIN_DONATION_IDR) {
      return NextResponse.json(
        { error: 'Minimum donation amount is Rp 1.000.' },
        { status: 400 }
      );
    }
    if (amountIdr > MAX_DONATION_IDR) {
      return NextResponse.json(
        { error: 'Maximum single QRIS donation is Rp 10.000.000.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.BAYARGG_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'BAYAR GG API key is not configured.' },
        { status: 503 }
      );
    }

    const sanitizedNote =
      typeof body?.note === 'string'
        ? body.note.replace(/\s+/g, ' ').trim().slice(0, 80)
        : '';
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const orderId = `SF-DONATE-${Date.now()}-${suffix}`;
    const paymentMethod = process.env.BAYARGG_PAYMENT_METHOD || 'qris';
    const description = sanitizedNote
      ? `${orderId} - SkillForge Donation (${sanitizedNote})`
      : `${orderId} - SkillForge Donation`;

    // Send the custom donation amount directly without PPN/tax adjustment.
    const bayarGgResponse = await fetch(BAYARGG_CREATE_PAYMENT_URL, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        amount: amountIdr,
        payment_method: paymentMethod,
        description,
        payment_url: 'https://www.bayar.gg/pay',
      }),
      cache: 'no-store',
    });

    const rawResponse = (await bayarGgResponse.json().catch(() => null)) as
      | BayarGgRecord
      | null;

    if (!bayarGgResponse.ok || !rawResponse) {
      console.error('BAYAR GG donate create-payment error:', bayarGgResponse.status, rawResponse);
      const gatewayMessage = rawResponse
        ? pickString(rawResponse, ['message', 'error'])
        : null;
      return NextResponse.json(
        {
          error:
            gatewayMessage ||
            'Could not create donation QRIS right now. Please try again.',
        },
        { status: 502 }
      );
    }

    const payload =
      (rawResponse.data as BayarGgRecord | undefined) ??
      (rawResponse.result as BayarGgRecord | undefined) ??
      rawResponse;

    const gatewayInvoiceId = pickString(payload, [
      'invoice',
      'invoice_id',
      'invoice_number',
      'gateway_invoice_id',
      'id',
    ]);
    if (!gatewayInvoiceId) {
      console.error('BAYAR GG donate response missing invoice:', rawResponse);
      return NextResponse.json(
        { error: 'Payment gateway did not return an invoice ID.' },
        { status: 502 }
      );
    }

    const rawPaymentUrl = pickString(payload, [
      'payment_url',
      'checkout_url',
      'invoice_url',
      'url',
    ]);
    const paymentUrl = rawPaymentUrl
      ? rawPaymentUrl.startsWith('/')
        ? `https://www.bayar.gg${rawPaymentUrl}`
        : rawPaymentUrl
      : null;

    const qrString =
      pickString(payload, [
        'qr_string',
        'qr_code',
        'qris_string',
        'qr_content',
        'qr_data',
      ]) || pickString(payload, ['qr_url', 'qris_url', 'qr_image']);

    const finalAmount =
      pickNumber(payload, [
        'final_amount',
        'total_amount',
        'grand_total',
        'amount_total',
        'total',
        'amount',
        'nominal',
      ]) ?? amountIdr;

    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    return NextResponse.json({
      order_id: orderId,
      invoice: gatewayInvoiceId,
      amount_idr: amountIdr,
      final_amount_idr: finalAmount,
      payment_url: paymentUrl,
      qr_string: qrString,
      expires_at: expiresAt,
    });
  } catch (error) {
    console.error('Donate checkout error:', error);
    return NextResponse.json(
      { error: 'Could not start donation checkout.' },
      { status: 500 }
    );
  }
}
