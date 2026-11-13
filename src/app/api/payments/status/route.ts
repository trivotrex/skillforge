import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  applyMidtransStatus,
  formatIdr,
  type MidtransNotification,
} from '@/lib/payments';
import type { PaymentTransaction } from '@/types/database';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('order_id');
    if (!orderId) {
      return NextResponse.json({ error: 'order_id is required.' }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data: transaction, error: transactionError } = await admin
      .from('payment_transactions')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle();

    if (transactionError) throw transactionError;
    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found.' }, { status: 404 });
    }
    if (transaction.user_id !== auth.user.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      return NextResponse.json({ error: 'Midtrans is not configured.' }, { status: 500 });
    }

    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
    const statusUrl = isProduction
      ? `https://api.midtrans.com/v2/${encodeURIComponent(orderId)}/status`
      : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderId)}/status`;

    let current = transaction as PaymentTransaction;
    let activated = false;

    try {
      const midtransResponse = await fetch(statusUrl, {
        headers: {
          Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      if (midtransResponse.ok) {
        const payload = (await midtransResponse.json()) as MidtransNotification;
        const result = await applyMidtransStatus(current, payload);
        current = result.transaction;
        activated = result.activated;
      }
    } catch (statusError) {
      console.warn('Could not refresh Midtrans status:', statusError);
    }

    return NextResponse.json({
      transaction: current,
      activated,
      receipt: {
        merchant: 'SkillForge (skillforge.my.id)',
        order_id: current.order_id,
        date: current.created_at,
        item:
          current.plan_tier === 'plus'
            ? 'SkillForge Plus Membership - 30 Hari'
            : 'SkillForge Pro Membership - 30 Hari',
        amount_idr: current.amount_idr,
        amount_label: formatIdr(current.amount_idr),
        payment_type: current.payment_type,
        status: current.status,
      },
    });
  } catch (error) {
    console.error('Payment status error:', error);
    return NextResponse.json({ error: 'Could not load payment status.' }, { status: 500 });
  }
}
