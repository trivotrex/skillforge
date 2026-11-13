import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { applyMidtransStatus, type MidtransNotification } from '@/lib/payments';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import type { PaymentTransaction } from '@/types/database';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({ ok: true, service: 'skillforge-midtrans-webhook' });
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json().catch(() => null)) as MidtransNotification | null;

    // Midtrans's dashboard "Test notification URL" can send a placeholder
    // notification without a real order. Acknowledge reachability with 200.
    if (!payload || !payload.order_id) {
      return NextResponse.json({ ok: true, ignored: true, service: 'skillforge-midtrans-webhook' });
    }

    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = payload;

    const admin = getSupabaseAdmin();
    const { data: transaction, error: transactionError } = await admin
      .from('payment_transactions')
      .select('*')
      .eq('order_id', order_id)
      .maybeSingle();

    if (transactionError) throw transactionError;
    if (!transaction) {
      // Unknown/test order: acknowledge so Midtrans does not mark the URL as
      // failed or retry forever. No subscription state is changed.
      return NextResponse.json({
        ok: true,
        ignored: true,
        reason: 'unknown order',
        order_id,
      });
    }

    if (!status_code || !gross_amount || !signature_key) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'incomplete notification' });
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      return NextResponse.json({ error: 'Midtrans is not configured.' }, { status: 500 });
    }

    const expected = createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex');

    const expectedBuffer = Buffer.from(expected, 'utf8');
    const receivedBuffer = Buffer.from(signature_key, 'utf8');

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 });
    }

    if (fraud_status === 'challenge' || fraud_status === 'deny') {
      console.warn('Midtrans fraud review required:', {
        order_id,
        transaction_status,
        fraud_status,
      });
    }

    const result = await applyMidtransStatus(
      transaction as PaymentTransaction,
      payload
    );

    return NextResponse.json({
      ok: true,
      order_id,
      status: result.transaction.status,
      activated: result.activated,
    });
  } catch (error) {
    console.error('Midtrans webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
