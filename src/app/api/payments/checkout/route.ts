import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { PAID_PLANS, type PaidPlanTier } from '@/lib/payments';

export const runtime = 'nodejs';

interface CheckoutBody {
  planTier?: string;
  consentAccepted?: boolean;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutBody;
    const planTier = body.planTier as PaidPlanTier;

    if (planTier !== 'plus' && planTier !== 'pro') {
      return NextResponse.json({ error: 'Invalid plan.' }, { status: 400 });
    }

    if (body.consentAccepted !== true) {
      return NextResponse.json(
        { error: 'Persetujuan transaksi wajib dicentang sebelum pembayaran.' },
        { status: 400 }
      );
    }

    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Silakan masuk untuk melanjutkan pembayaran.' }, { status: 401 });
    }

    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) {
      return NextResponse.json(
        { error: 'Midtrans server key belum dikonfigurasi.' },
        { status: 503 }
      );
    }

    const plan = PAID_PLANS[planTier];
    const orderId = `SF-${planTier.toUpperCase()}-${Date.now()}-${auth.user.id.slice(0, 6)}`;
    const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
    const snapUrl = isProduction
      ? 'https://app.midtrans.com/snap/v1/transactions'
      : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

    const admin = getSupabaseAdmin();
    const { data: transaction, error: transactionError } = await admin
      .from('payment_transactions')
      .insert({
        order_id: orderId,
        user_id: auth.user.id,
        plan_tier: planTier,
        amount_idr: plan.amountIdr,
        currency: 'IDR',
        status: 'pending',
        customer_consent_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (transactionError || !transaction) {
      console.error('Could not create payment transaction:', transactionError);
      return NextResponse.json(
        {
          error:
            'Tabel pembayaran belum siap. Jalankan supabase/migrations/20261113_midtrans_production.sql.',
        },
        { status: 500 }
      );
    }

    const enabledPayments = [
      'other_qris',
      'gopay',
      'dana',
      'shopeepay',
      'credit_card',
      'mandiri_clickpay',
      'echannel',
      'bni_va',
      'bri_va',
      'permata_va',
      'cimb_va',
      ...(process.env.MIDTRANS_ENABLE_BCA_VA === 'true' ? ['bca_va'] : []),
    ];

    const firstName = auth.profile?.full_name?.trim().split(/\s+/)[0] || 'Student';

    const midtransPayload = {
      transaction_details: {
        order_id: orderId,
        gross_amount: plan.amountIdr,
      },
      item_details: [
        {
          id: planTier,
          price: plan.amountIdr,
          quantity: 1,
          name: plan.itemName,
          category: 'Software',
          merchant_name: 'SkillForge',
        },
      ],
      customer_details: {
        first_name: firstName,
        email: auth.user.email || auth.profile?.college_email || '',
      },
      credit_card: {
        secure: true,
      },
      enabled_payments: enabledPayments,
      callbacks: {
        finish: 'https://skillforge.my.id/settings?payment=success',
      },
    };

    const midtransResponse = await fetch(snapUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(midtransPayload),
    });

    const midtransData = (await midtransResponse.json().catch(() => null)) as
      | { token?: string; redirect_url?: string; error_messages?: string[] }
      | null;

    if (!midtransResponse.ok || !midtransData?.token) {
      console.error('Midtrans Snap error:', midtransResponse.status, midtransData);
      return NextResponse.json(
        {
          error:
            midtransData?.error_messages?.join(', ') ||
            'Midtrans tidak dapat membuat transaksi. Silakan coba lagi.',
        },
        { status: 502 }
      );
    }

    await admin
      .from('payment_transactions')
      .update({
        snap_token: midtransData.token,
        snap_redirect_url: midtransData.redirect_url || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', transaction.id);

    return NextResponse.json({
      token: midtransData.token,
      redirect_url: midtransData.redirect_url || null,
      order_id: orderId,
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: 'Checkout gagal diproses.' }, { status: 500 });
  }
}
