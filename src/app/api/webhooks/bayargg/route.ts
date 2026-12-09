import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  applyBayarGgPaid,
  bayarGgStatus,
  extractBayarGgInvoice,
  extractFinalAmount,
  extractOrderId,
  type BayarGgWebhookPayload,
} from '@/lib/payments';
import type { PaymentTransaction } from '@/types/database';

export const runtime = 'nodejs';

function verifySignature(rawBody: string, request: Request): boolean {
  const secret = process.env.BAYARGG_WEBHOOK_SECRET?.trim();
  if (!secret) return false;

  const received = (
    request.headers.get('x-webhook-signature') ||
    request.headers.get('x-signature') ||
    request.headers.get('x-callback-signature') ||
    request.headers.get('x-bayargg-signature') ||
    ''
  ).trim();

  if (!received) return false;

  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const normalized = (
    received.startsWith('sha256=') ? received.slice('sha256='.length) : received
  ).toLowerCase();
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const receivedBuffer = Buffer.from(normalized, 'utf8');

  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export async function GET() {
  return NextResponse.json({ ok: true, service: 'skillforge-bayargg-webhook' });
}

export async function POST(request: Request) {
  try {
    if (!process.env.BAYARGG_WEBHOOK_SECRET?.trim()) {
      console.error('BAYARGG_WEBHOOK_SECRET is not configured; rejecting webhook.');
      return NextResponse.json(
        { error: 'Webhook secret is not configured.' },
        { status: 503 }
      );
    }

    const rawBody = await request.text();

    if (!verifySignature(rawBody, request)) {
      return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 });
    }

    let parsed: BayarGgWebhookPayload | null = null;
    try {
      parsed = JSON.parse(rawBody) as BayarGgWebhookPayload;
    } catch {
      return NextResponse.json({ ok: true, ignored: true, reason: 'invalid json' });
    }

    const payload =
      parsed && typeof parsed.data === 'object' && parsed.data !== null
        ? ({ ...(parsed.data as Record<string, unknown>), ...parsed } as BayarGgWebhookPayload)
        : parsed;

    if (!payload) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'empty payload' });
    }

    const invoice = extractBayarGgInvoice(payload);
    const orderId = extractOrderId(payload);
    if (!invoice && !orderId) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'missing reference' });
    }

    const admin = getSupabaseAdmin();
    let transaction: PaymentTransaction | null = null;

    if (invoice) {
      const { data, error } = await admin
        .from('payment_transactions')
        .select('*')
        .eq('gateway_invoice_id', invoice)
        .maybeSingle();
      if (error) throw error;
      transaction = data as PaymentTransaction | null;
    }

    if (!transaction && orderId) {
      const { data, error } = await admin
        .from('payment_transactions')
        .select('*')
        .eq('order_id', orderId)
        .maybeSingle();
      if (error) throw error;
      transaction = data as PaymentTransaction | null;
    }

    if (!transaction) {
      return NextResponse.json({
        ok: true,
        ignored: true,
        reason: 'unknown invoice',
        invoice,
        order_id: orderId,
      });
    }

    const nextStatus = bayarGgStatus(payload);
    const alreadyPaid =
      transaction.status === 'paid' || transaction.status === 'settled';

    if (nextStatus === 'paid') {
      const result = await applyBayarGgPaid(transaction, payload);
      return NextResponse.json({
        ok: true,
        order_id: result.transaction.order_id,
        payment_type:
          result.transaction.payment_type ??
          (result.transaction.plan_tier === 'boost' ? 'project_boost' : 'subscription'),
        status: result.transaction.status,
        activated: result.activated,
      });
    }

    if (alreadyPaid) {
      return NextResponse.json({
        ok: true,
        order_id: transaction.order_id,
        status: transaction.status,
        activated: false,
      });
    }

    const finalAmount = extractFinalAmount(
      payload,
      transaction.final_amount_idr ?? transaction.amount_idr
    );
    const paymentMethod =
      (typeof payload.payment_method === 'string' && payload.payment_method) ||
      (typeof payload.method === 'string' && payload.method) ||
      transaction.payment_method ||
      'qris';

    const { error: updateError } = await admin
      .from('payment_transactions')
      .update({
        status: nextStatus,
        final_amount_idr: finalAmount,
        payment_method: paymentMethod,
        raw_webhook_payload: payload,
        updated_at: new Date().toISOString(),
      })
      .eq('id', transaction.id);

    if (updateError) throw updateError;

    return NextResponse.json({
      ok: true,
      order_id: transaction.order_id,
      status: nextStatus,
      activated: false,
    });
  } catch (error) {
    console.error('BAYAR GG webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 });
  }
}
