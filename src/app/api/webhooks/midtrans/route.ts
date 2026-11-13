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
    const payload = (await request.json()) as MidtransNotification;
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
    } = payload;

    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return NextResponse.json({ error: 'Invalid notification payload.' }, { status: 400 });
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

    const admin = getSupabaseAdmin();
    const { data: transaction, error: transactionError } = await admin
      .from('payment_transactions')
      .select('*')
      .eq('order_id', order_id)
      .maybeSingle();

    if (transactionError) throw transactionError;
    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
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
