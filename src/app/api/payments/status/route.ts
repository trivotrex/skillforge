import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { PRICING_CATALOG } from '@/lib/pricing';
import {
  BAYARGG_CHECK_PAYMENT_URL,
  applyBayarGgPaid,
  bayarGgStatus,
  extractBayarGgInvoice,
  formatIdr,
  type BayarGgWebhookPayload,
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

    let current = transaction as PaymentTransaction;
    let activated = false;

    const invoice = current.gateway_invoice_id;
    const apiKey = process.env.BAYARGG_API_KEY;

    if (
      current.status === 'pending' &&
      invoice &&
      apiKey
    ) {
      try {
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

        if (bayarGgResponse.ok) {
          const raw = (await bayarGgResponse.json().catch(() => null)) as
            | BayarGgWebhookPayload
            | null;
          if (raw) {
            const payload = (
              typeof raw.data === 'object' && raw.data !== null
                ? { ...(raw.data as Record<string, unknown>), ...raw }
                : raw
            ) as BayarGgWebhookPayload;

            if (bayarGgStatus(payload) === 'paid') {
              const result = await applyBayarGgPaid(current, {
                ...payload,
                invoice: extractBayarGgInvoice(payload) || invoice,
              });
              current = result.transaction;
              activated = result.activated;
            }
          }
        }
      } catch (statusError) {
        console.warn('Could not refresh BAYAR GG status:', statusError);
      }
    }

    const isProjectBoost =
      current.payment_type === 'project_boost' || current.plan_tier === 'boost';
    const isCardStyle =
      current.payment_type === 'card_style' || current.plan_tier === 'card_style';

    let boostedUntil: string | null = null;
    if (isProjectBoost && current.project_id) {
      const { data: boostedProject } = await admin
        .from('organizations_or_projects')
        .select('boosted_until')
        .eq('id', current.project_id)
        .maybeSingle();
      boostedUntil = boostedProject?.boosted_until ?? null;
    }

    const { data: profile } = await admin
      .from('profiles')
      .select('subscription_tier, subscription_expires_at')
      .eq('id', auth.user.id)
      .maybeSingle();

    const receiptItem = isProjectBoost
      ? PRICING_CATALOG.projectBoost.itemName
      : isCardStyle
        ? 'SkillForge Card Style & Visual FX Add-On'
        : current.plan_tier === 'plus'
          ? PRICING_CATALOG.plus.itemName
          : PRICING_CATALOG.pro.itemName;

    return NextResponse.json({
      transaction: current,
      activated,
      status: current.status,
      payment_type:
        current.payment_type ??
        (isProjectBoost ? 'project_boost' : isCardStyle ? 'card_style' : 'subscription'),
      project_id: current.project_id ?? null,
      boosted_until: boostedUntil,
      tier: profile?.subscription_tier || current.plan_tier,
      expires_at: profile?.subscription_expires_at || null,
      receipt: {
        merchant: 'SkillForge (skillforge.my.id)',
        order_id: current.order_id,
        invoice: current.gateway_invoice_id,
        date: current.created_at,
        item: receiptItem,
        amount_idr: current.final_amount_idr ?? current.amount_idr,
        amount_label: formatIdr(current.final_amount_idr ?? current.amount_idr),
        payment_method: current.payment_method || 'qris',
        status: current.status,
      },
    });
  } catch (error) {
    console.error('Payment status error:', error);
    return NextResponse.json({ error: 'Could not load payment status.' }, { status: 500 });
  }
}
