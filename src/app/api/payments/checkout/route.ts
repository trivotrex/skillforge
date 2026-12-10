import { NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/serverAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { PRICING_CATALOG } from '@/lib/pricing';
import {
  calculateCardStylePriceIdr,
  normalizeCardEffects,
  normalizeCardTheme,
} from '@/lib/cardThemes';
import type { SubscriptionTier } from '@/types/database';
import {
  BAYARGG_CREATE_PAYMENT_URL,
  type PaidPlanTier,
} from '@/lib/payments';

export const runtime = 'nodejs';

interface CheckoutBody {
  paymentType?: 'subscription' | 'project_boost' | 'card_style';
  planTier?: string;
  projectId?: string;
  cardTheme?: string;
  cardEffects?: string[];
  consentAccepted?: boolean;
}

type BayarGgRecord = Record<string, unknown>;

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

const CHECKOUT_PLAN_AMOUNTS: Record<
  PaidPlanTier,
  { displayAmountIdr: number; gatewayAmountIdr: number }
> = {
  plus: {
    displayAmountIdr: PRICING_CATALOG.plus.priceIdr,
    gatewayAmountIdr: PRICING_CATALOG.plus.gatewayAmountIdr,
  },
  pro: {
    displayAmountIdr: PRICING_CATALOG.pro.priceIdr,
    gatewayAmountIdr: PRICING_CATALOG.pro.gatewayAmountIdr,
  },
};

// Plus -> Pro upgrade: 9709 + 3% QRIS fee (291) = exact Rp 10.000 total
const PLUS_TO_PRO_UPGRADE_AMOUNTS = {
  displayAmountIdr: PRICING_CATALOG.plusToProUpgrade.priceIdr,
  gatewayAmountIdr: PRICING_CATALOG.plusToProUpgrade.gatewayAmountIdr,
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutBody;
    const paymentType = body.paymentType ?? 'subscription';

    if (
      paymentType !== 'subscription' &&
      paymentType !== 'project_boost' &&
      paymentType !== 'card_style'
    ) {
      return NextResponse.json({ error: 'Invalid payment type.' }, { status: 400 });
    }

    const planTier = body.planTier as PaidPlanTier;
    const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : '';

    if (paymentType === 'subscription' && planTier !== 'plus' && planTier !== 'pro') {
      return NextResponse.json({ error: 'Invalid plan.' }, { status: 400 });
    }

    if ((paymentType === 'project_boost' || paymentType === 'card_style') && !projectId) {
      return NextResponse.json(
        { error: 'Project ID wajib disertakan.' },
        { status: 400 }
      );
    }

    if (body.consentAccepted !== true) {
      return NextResponse.json(
        { error: 'Persetujuan transaksi wajib dicentang sebelum pembayaran.' },
        { status: 400 }
      );
    }

    const auth = await getRequestUser(request);
    if (!auth) {
      return NextResponse.json(
        { error: 'Silakan masuk untuk melanjutkan pembayaran.' },
        { status: 401 }
      );
    }

    const admin = getSupabaseAdmin();

    // Card Style Themes & FX Add-Ons: free for admin or Rp 0 classic; QRIS for paid regular users
    if (paymentType === 'card_style') {
      const normalizedTheme = normalizeCardTheme(body.cardTheme);
      const normalizedEffects = normalizeCardEffects(body.cardEffects);
      const totalIdr = calculateCardStylePriceIdr(normalizedTheme, normalizedEffects, {
        isAdmin: auth.isAdmin,
      });

      const { data: project, error: projectLookupError } = await admin
        .from('organizations_or_projects')
        .select('id, title, creator_id')
        .eq('id', projectId)
        .maybeSingle();

      if (projectLookupError) throw projectLookupError;
      if (!project) {
        return NextResponse.json({ error: 'Project tidak ditemukan.' }, { status: 404 });
      }
      if (!auth.isAdmin && project.creator_id !== auth.user.id) {
        return NextResponse.json(
          { error: 'Only the project owner or an admin can style this card.' },
          { status: 403 }
        );
      }

      if (auth.isAdmin || totalIdr === 0) {
        const { error: styleErr } = await admin
          .from('organizations_or_projects')
          .update({
            card_theme: normalizedTheme,
            card_effects: normalizedEffects,
          })
          .eq('id', project.id);

        if (styleErr && !/card_theme|card_effects|column/i.test(styleErr.message || '')) {
          throw styleErr;
        }

        return NextResponse.json({
          status: 'paid',
          alreadyActive: true,
          admin_complimentary: auth.isAdmin,
          order_id: `SF-STYLE-${Date.now()}`,
          payment_type: 'card_style',
          project_id: project.id,
          cardTheme: normalizedTheme,
          cardEffects: normalizedEffects,
          amount_idr: 0,
        });
      }

      const apiKey = process.env.BAYARGG_API_KEY?.trim();
      if (!apiKey) {
        return NextResponse.json(
          { error: 'Payment gateway is not configured for paid card styles yet.' },
          { status: 503 }
        );
      }

      const orderId = `SF-STYLE-${Date.now()}-${auth.user.id.slice(0, 6)}`;
      const siteUrl = (
        process.env.NEXT_PUBLIC_SITE_URL || 'https://www.skillforge.my.id'
      ).replace(/\/+$/, '');
      const paymentMethod = process.env.BAYARGG_PAYMENT_METHOD || 'qris';
      const gatewayAmountIdr = Math.max(1000, Math.round(totalIdr / 1.03));
      const bayarRes = await fetch(BAYARGG_CREATE_PAYMENT_URL, {
        method: 'POST',
        headers: {
          'X-API-Key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          amount: gatewayAmountIdr,
          payment_method: paymentMethod,
          description: `${orderId} - SkillForge Card Style (${normalizedTheme}${
            normalizedEffects.length ? ` + ${normalizedEffects.join(',')}` : ''
          })`,
          payment_url: 'https://www.bayar.gg/pay',
          callback_url: `${siteUrl}/api/webhooks/bayargg`,
        }),
        cache: 'no-store',
      });

      const raw = (await bayarRes.json().catch(() => null)) as BayarGgRecord | null;
      if (!bayarRes.ok || !raw) {
        return NextResponse.json(
          { error: 'Could not create QRIS invoice for card style.' },
          { status: 502 }
        );
      }
      const dataObj =
        (raw.data as BayarGgRecord | undefined) ??
        (raw.result as BayarGgRecord | undefined) ??
        raw;
      const gatewayInvoiceId = pickString(dataObj, [
        'invoice',
        'invoice_id',
        'invoice_number',
        'gateway_invoice_id',
        'id',
      ]);
      if (!gatewayInvoiceId) {
        return NextResponse.json(
          { error: 'BAYAR GG did not return a valid invoice ID for card style.' },
          { status: 502 }
        );
      }

      const rawUrl = pickString(dataObj, ['payment_url', 'checkout_url', 'invoice_url', 'url']);
      const paymentUrl = rawUrl
        ? rawUrl.startsWith('/')
          ? `https://www.bayar.gg${rawUrl}`
          : rawUrl
        : null;
      const qrString =
        pickString(dataObj, [
          'qr_string',
          'qr_code',
          'qris_string',
          'qr_content',
          'qr_data',
        ]) || pickString(dataObj, ['qr_url', 'qris_url', 'qr_image']);
      const finalAmount =
        pickNumber(dataObj, [
          'final_amount',
          'total_amount',
          'grand_total',
          'amount_total',
          'total',
          'amount',
          'nominal',
        ]) ?? totalIdr;
      const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

      const { error: txError } = await admin.from('payment_transactions').insert({
        order_id: orderId,
        gateway_invoice_id: gatewayInvoiceId,
        user_id: auth.user.id,
        payment_type: 'card_style',
        plan_tier: 'card_style',
        project_id: project.id,
        amount_idr: totalIdr,
        final_amount_idr: finalAmount,
        currency: 'IDR',
        payment_method: paymentMethod,
        payment_url: paymentUrl,
        qr_string: qrString,
        status: 'pending',
        expires_at: expiresAt,
        customer_consent_at: new Date().toISOString(),
        metadata: {
          cardTheme: normalizedTheme,
          cardEffects: normalizedEffects,
        },
      });

      if (txError) {
        console.error('Could not record card_style payment transaction:', txError);
        return NextResponse.json(
          {
            error:
              'Payment database migration is required for Card Style orders. Run the latest SQL migration in Supabase.',
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        status: 'pending',
        order_id: orderId,
        invoice: gatewayInvoiceId,
        payment_type: 'card_style',
        project_id: project.id,
        cardTheme: normalizedTheme,
        cardEffects: normalizedEffects,
        amount_idr: totalIdr,
        final_amount_idr: finalAmount,
        paymentUrl,
        payment_url: paymentUrl,
        qr_string: qrString,
        expires_at: expiresAt,
      });
    }

    // Complimentary Rp 0 activation for super-admin account (na.bonafena@gmail.com)
    if (auth.isAdmin) {
      if (paymentType === 'project_boost') {
        const { data: project, error: projectLookupError } = await admin
          .from('organizations_or_projects')
          .select('id, title, is_boosted, boosted_until, boost_count')
          .eq('id', projectId)
          .maybeSingle();

        if (projectLookupError) throw projectLookupError;
        if (!project) {
          return NextResponse.json({ error: 'Project tidak ditemukan.' }, { status: 404 });
        }

        const nowMs = Date.now();
        const existingUntilMs = project.boosted_until
          ? new Date(project.boosted_until).getTime()
          : 0;
        const baseMs = existingUntilMs > nowMs ? existingUntilMs : nowMs;
        const nextBoostedUntil = new Date(baseMs + 7 * 24 * 60 * 60 * 1000).toISOString();
        const nextCount = (Number(project.boost_count) || 0) + 1;

        const { error: boostErr } = await admin
          .from('organizations_or_projects')
          .update({
            is_boosted: true,
            boosted_until: nextBoostedUntil,
            boost_count: nextCount,
          })
          .eq('id', project.id);

        if (boostErr) throw boostErr;

        return NextResponse.json({
          status: 'paid',
          admin_complimentary: true,
          order_id: `SF-ADMIN-BOOST-${Date.now()}`,
          invoice: 'ADMIN-COMPLIMENTARY',
          payment_type: 'project_boost',
          project_id: project.id,
          amount_idr: 0,
          final_amount_idr: 0,
          boosted_until: nextBoostedUntil,
        });
      }

      const targetTier: PaidPlanTier = planTier === 'plus' ? 'plus' : 'pro';
      const tenYearsFromNow = new Date(Date.now() + 10 * 365 * 24 * 60 * 60 * 1000).toISOString();
      await admin
        .from('profiles')
        .update({
          subscription_tier: targetTier,
          subscription_expires_at: tenYearsFromNow,
          subscription_updated_at: new Date().toISOString(),
        })
        .eq('id', auth.user.id);

      return NextResponse.json({
        status: 'paid',
        admin_complimentary: true,
        order_id: `SF-ADMIN-${targetTier.toUpperCase()}-${Date.now()}`,
        invoice: 'ADMIN-COMPLIMENTARY',
        payment_type: 'subscription',
        tier: targetTier,
        amount_idr: 0,
        final_amount_idr: 0,
        expires_at: tenYearsFromNow,
      });
    }

    const apiKey = process.env.BAYARGG_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'BAYAR GG API key belum dikonfigurasi.' },
        { status: 503 }
      );
    }

    let isPlusToProUpgrade = false;
    let displayAmountIdr: number;
    let gatewayAmountIdr: number;
    let orderId: string;
    let description: string;
    let resolvedPlanTier: PaidPlanTier | 'boost';
    let resolvedProjectId: string | null = null;

    if (paymentType === 'project_boost') {
      const { data: project, error: projectLookupError } = await admin
        .from('organizations_or_projects')
        .select('id, creator_id, title, status')
        .eq('id', projectId)
        .maybeSingle();

      if (projectLookupError) throw projectLookupError;
      if (!project) {
        return NextResponse.json({ error: 'Project tidak ditemukan.' }, { status: 404 });
      }
      if (project.creator_id !== auth.user.id) {
        return NextResponse.json(
          { error: 'Hanya pemilik project yang dapat melakukan boost.' },
          { status: 403 }
        );
      }

      displayAmountIdr = PRICING_CATALOG.projectBoost.priceIdr;
      gatewayAmountIdr = PRICING_CATALOG.projectBoost.gatewayAmountIdr;
      orderId = `SF-BOOST-${Date.now()}-${auth.user.id.slice(0, 6)}`;
      description = `${orderId} - SkillForge Project Boost (7 Hari)`;
      resolvedPlanTier = 'boost';
      resolvedProjectId = project.id;
    } else {
      const { data: currentProfile } = await admin
        .from('profiles')
        .select('subscription_tier, subscription_expires_at')
        .eq('id', auth.user.id)
        .maybeSingle();

      const currentTier = (currentProfile?.subscription_tier || 'free') as SubscriptionTier;
      const currentExpiry = currentProfile?.subscription_expires_at
        ? new Date(currentProfile.subscription_expires_at).getTime()
        : null;
      const isPlusActive =
        currentTier === 'plus' && (currentExpiry === null || currentExpiry > Date.now());
      isPlusToProUpgrade = planTier === 'pro' && isPlusActive;

      const checkoutAmounts = isPlusToProUpgrade
        ? PLUS_TO_PRO_UPGRADE_AMOUNTS
        : CHECKOUT_PLAN_AMOUNTS[planTier];

      displayAmountIdr = checkoutAmounts.displayAmountIdr;
      gatewayAmountIdr = checkoutAmounts.gatewayAmountIdr;
      orderId = `SF-${planTier.toUpperCase()}-${Date.now()}-${auth.user.id.slice(0, 6)}`;
      description = isPlusToProUpgrade
        ? `${orderId} - SkillForge Upgrade Plus to Pro (30 Hari)`
        : `${orderId} - SkillForge ${planTier === 'pro' ? 'Pro' : 'Plus'} (30 Hari)`;
      resolvedPlanTier = planTier;
    }

    const paymentMethod = process.env.BAYARGG_PAYMENT_METHOD || 'qris';
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || 'https://skillforge.my.id'
    ).replace(/\/+$/, '');
    const callbackUrl = `${siteUrl}/api/webhooks/bayargg`;

    const bayarGgResponse = await fetch(BAYARGG_CREATE_PAYMENT_URL, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        amount: gatewayAmountIdr,
        payment_method: paymentMethod,
        description,
        payment_url: 'https://www.bayar.gg/pay',
        callback_url: callbackUrl,
      }),
      cache: 'no-store',
    });

    const rawResponse = (await bayarGgResponse.json().catch(() => null)) as
      | BayarGgRecord
      | null;

    if (!bayarGgResponse.ok || !rawResponse) {
      console.error('BAYAR GG create-payment error:', bayarGgResponse.status, rawResponse);
      const gatewayMessage = rawResponse
        ? pickString(rawResponse, ['message', 'error'])
        : null;
      return NextResponse.json(
        {
          error:
            gatewayMessage ||
            'BAYAR GG tidak dapat membuat transaksi. Silakan coba lagi.',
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
      console.error('BAYAR GG response missing invoice:', rawResponse);
      return NextResponse.json(
        { error: 'BAYAR GG tidak mengembalikan ID invoice.' },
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
      ]) ?? displayAmountIdr;
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    const transactionRow = {
      order_id: orderId,
      gateway_invoice_id: gatewayInvoiceId,
      user_id: auth.user.id,
      payment_type: paymentType,
      plan_tier: resolvedPlanTier,
      project_id: resolvedProjectId,
      amount_idr: displayAmountIdr,
      final_amount_idr: finalAmount,
      currency: 'IDR',
      payment_method: paymentMethod,
      payment_url: paymentUrl,
      qr_string: qrString,
      status: 'pending',
      expires_at: expiresAt,
      customer_consent_at: new Date().toISOString(),
    };

    let { error: transactionError } = await admin
      .from('payment_transactions')
      .insert(transactionRow);

    // Fallback if production DB still has the older CHECK (amount_idr IN (15000, 25000)) constraint
    if (
      transactionError &&
      isPlusToProUpgrade &&
      transactionError.code === '23514'
    ) {
      const retry = await admin.from('payment_transactions').insert({
        ...transactionRow,
        amount_idr: CHECKOUT_PLAN_AMOUNTS.pro.displayAmountIdr,
      });
      transactionError = retry.error;
    }

    if (transactionError) {
      console.error('Could not create payment transaction:', transactionError);
      return NextResponse.json(
        {
          error:
            'Tabel pembayaran belum siap. Jalankan migrasi pembayaran terbaru di Supabase.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      order_id: orderId,
      invoice: gatewayInvoiceId,
      payment_type: paymentType,
      project_id: resolvedProjectId,
      amount_idr: displayAmountIdr,
      final_amount_idr: finalAmount,
      is_upgrade: isPlusToProUpgrade,
      payment_url: paymentUrl,
      qr_string: qrString,
      expires_at: expiresAt,
    });
  } catch (error) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: 'Checkout gagal diproses.' }, { status: 500 });
  }
}
