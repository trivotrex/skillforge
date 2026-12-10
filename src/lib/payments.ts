import type {
  PaymentStatus,
  PaymentTransaction,
  Profile,
  SubscriptionTier,
} from '@/types/database';
import { PRICING_CATALOG, formatIdr } from '@/lib/pricing';
import { normalizeCardEffects, normalizeCardTheme } from '@/lib/cardThemes';
import { getSupabaseAdmin } from './supabaseAdmin';

export { formatIdr };

export type PaidPlanTier = Exclude<SubscriptionTier, 'free'>;

export const BAYARGG_CREATE_PAYMENT_URL = 'https://www.bayar.gg/api/create-payment.php';
export const BAYARGG_CHECK_PAYMENT_URL = 'https://www.bayar.gg/api/check-payment.php';

export const PAID_PLANS: Record<
  PaidPlanTier,
  {
    amountIdr: number;
    gatewayAmountIdr: number;
    itemName: string;
    planName: string;
    shortLabel: string;
  }
> = {
  plus: {
    amountIdr: PRICING_CATALOG.plus.priceIdr,
    gatewayAmountIdr: PRICING_CATALOG.plus.gatewayAmountIdr,
    itemName: PRICING_CATALOG.plus.itemName,
    planName: PRICING_CATALOG.plus.name,
    shortLabel: PRICING_CATALOG.plus.shortLabel,
  },
  pro: {
    amountIdr: PRICING_CATALOG.pro.priceIdr,
    gatewayAmountIdr: PRICING_CATALOG.pro.gatewayAmountIdr,
    itemName: PRICING_CATALOG.pro.itemName,
    planName: PRICING_CATALOG.pro.name,
    shortLabel: PRICING_CATALOG.pro.shortLabel,
  },
};

export interface BayarGgWebhookPayload {
  invoice?: string;
  invoice_id?: string;
  gateway_invoice_id?: string;
  order_id?: string;
  description?: string;
  status?: string;
  payment_status?: string;
  transaction_status?: string;
  paid?: boolean;
  amount?: number | string;
  final_amount?: number | string;
  total?: number | string;
  nominal?: number | string;
  payment_method?: string;
  method?: string;
  payment_url?: string;
  qr_string?: string;
  qr_url?: string;
  [key: string]: unknown;
}

const PAID_STATUSES = new Set([
  'paid',
  'success',
  'settled',
  'settlement',
  'completed',
  'complete',
  'captured',
  'capture',
]);

export function bayarGgStatus(payload: BayarGgWebhookPayload): PaymentStatus {
  if (payload.paid === true) return 'paid';

  const raw = String(
    payload.status ?? payload.payment_status ?? payload.transaction_status ?? ''
  ).toLowerCase();

  if (PAID_STATUSES.has(raw)) return 'paid';
  if (raw === 'expired' || raw === 'expire') return 'expired';
  if (raw === 'failed' || raw === 'failure' || raw === 'deny') return 'failed';
  if (raw === 'cancelled' || raw === 'canceled' || raw === 'cancel') return 'cancelled';
  return 'pending';
}

export function isBayarGgPaid(payload: BayarGgWebhookPayload): boolean {
  return bayarGgStatus(payload) === 'paid';
}

export function extractBayarGgInvoice(payload: BayarGgWebhookPayload): string | null {
  const value = payload.invoice ?? payload.invoice_id ?? payload.gateway_invoice_id;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function extractOrderId(payload: BayarGgWebhookPayload): string | null {
  if (typeof payload.order_id === 'string') {
    const value = payload.order_id.trim();
    if (value.startsWith('SF-')) return value;
  }

  const description =
    typeof payload.description === 'string' ? payload.description : '';
  const match = description.match(/SF-(?:PLUS|PRO|BOOST|STYLE)-\d+(?:-[A-Za-z0-9]+)?/);
  return match ? match[0] : null;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function extractFinalAmount(
  payload: BayarGgWebhookPayload,
  fallback: number
): number {
  const value =
    payload.final_amount ?? payload.amount ?? payload.total ?? payload.nominal;
  const parsed = typeof value === 'string' ? Number(value) : value;
  return typeof parsed === 'number' && Number.isFinite(parsed) && parsed > 0
    ? Math.round(parsed)
    : fallback;
}

export interface SettlementResult {
  transaction: PaymentTransaction;
  activated: boolean;
}

/**
 * Applies a BAYAR GG paid notification idempotently. The first paid
 * notification activates the 30-day membership and sends the receipt email.
 */
export async function applyBayarGgPaid(
  transaction: PaymentTransaction,
  payload: BayarGgWebhookPayload
): Promise<SettlementResult> {
  const admin = getSupabaseAdmin();
  const wasPaid = transaction.status === 'paid' || transaction.status === 'settled';
  const finalAmount = extractFinalAmount(
    payload,
    transaction.final_amount_idr ?? transaction.amount_idr
  );
  const paymentMethod =
    (typeof payload.payment_method === 'string' && payload.payment_method) ||
    (typeof payload.method === 'string' && payload.method) ||
    transaction.payment_method ||
    'qris';

  const { data: updated, error: updateError } = await admin
    .from('payment_transactions')
    .update({
      status: 'paid',
      final_amount_idr: finalAmount,
      payment_method: paymentMethod,
      raw_webhook_payload: payload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', transaction.id)
    .select('*')
    .single();

  if (updateError) throw updateError;

  const updatedTransaction = updated as PaymentTransaction;

  if (transaction.payment_type === 'card_style' || transaction.plan_tier === 'card_style') {
    if (wasPaid) {
      return { transaction: updatedTransaction, activated: false };
    }

    if (transaction.project_id) {
      const meta = (transaction.metadata ?? {}) as Record<string, unknown>;
      let rawTheme = meta.cardTheme;
      let rawEffects = meta.cardEffects;

      if (!rawTheme && typeof payload.description === 'string') {
        const descMatch = payload.description.match(/SkillForge Card Style \(([^)]+)\)/);
        if (descMatch?.[1]) {
          const [themePart, effectsPart] = descMatch[1].split('+').map((s) => s.trim());
          rawTheme = themePart;
          rawEffects = effectsPart ? effectsPart.split(',').map((e) => e.trim()) : [];
        }
      }

      const normalizedTheme = normalizeCardTheme(rawTheme);
      const normalizedEffects = normalizeCardEffects(rawEffects);

      const { error: styleError } = await admin
        .from('organizations_or_projects')
        .update({
          card_theme: normalizedTheme,
          card_effects: normalizedEffects,
        })
        .eq('id', transaction.project_id);

      if (styleError) throw styleError;
    }

    await sendReceiptEmail(updatedTransaction, paymentMethod, finalAmount);
    return { transaction: updatedTransaction, activated: true };
  }

  if (transaction.payment_type === 'project_boost' || transaction.plan_tier === 'boost') {
    if (wasPaid) {
      return { transaction: updatedTransaction, activated: false };
    }

    if (transaction.project_id) {
      const { data: proj, error: projFetchError } = await admin
        .from('organizations_or_projects')
        .select('boosted_until, boost_count')
        .eq('id', transaction.project_id)
        .maybeSingle();

      if (projFetchError) throw projFetchError;

      const parsedExpiry = proj?.boosted_until ? new Date(proj.boosted_until).getTime() : 0;
      const existingBoostExpiry = Number.isFinite(parsedExpiry) ? parsedExpiry : 0;
      const baseMs = existingBoostExpiry > Date.now() ? existingBoostExpiry : Date.now();
      const nextBoostedUntil = new Date(baseMs + 7 * 24 * 60 * 60 * 1000).toISOString();

      const { error: boostError } = await admin
        .from('organizations_or_projects')
        .update({
          is_boosted: true,
          boosted_until: nextBoostedUntil,
          boost_count: (proj?.boost_count ?? 0) + 1,
        })
        .eq('id', transaction.project_id);

      if (boostError) throw boostError;
    }

    await sendReceiptEmail(updatedTransaction, paymentMethod, finalAmount);
    return { transaction: updatedTransaction, activated: true };
  }

  const tierRank: Record<SubscriptionTier, number> = { free: 0, plus: 1, pro: 2 };
  const subscriptionTier: PaidPlanTier = transaction.plan_tier === 'plus' ? 'plus' : 'pro';
  const { data: currentProfile } = await admin
    .from('profiles')
    .select('subscription_tier, subscription_expires_at')
    .eq('id', transaction.user_id)
    .maybeSingle();
  const currentTier = (currentProfile?.subscription_tier || 'free') as SubscriptionTier;
  const currentExpiry = currentProfile?.subscription_expires_at
    ? new Date(currentProfile.subscription_expires_at).getTime()
    : 0;
  const alreadyActive =
    currentExpiry > Date.now() && tierRank[currentTier] >= tierRank[subscriptionTier];

  if (wasPaid && alreadyActive) {
    return { transaction: updatedTransaction, activated: false };
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const { error: profileError } = await admin
    .from('profiles')
    .update({
      subscription_tier: subscriptionTier,
      subscription_expires_at: expiresAt,
      subscription_updated_at: now.toISOString(),
    })
    .eq('id', transaction.user_id);

  if (profileError) throw profileError;

  const { error: projectError } = await admin
    .from('organizations_or_projects')
    .update({
      owner_tier: subscriptionTier,
      is_pro_highlighted: subscriptionTier === 'pro',
    })
    .eq('creator_id', transaction.user_id);

  if (projectError) {
    console.warn('Could not sync project tier after payment:', projectError);
  }

  await sendReceiptEmail(updatedTransaction, paymentMethod, finalAmount);

  return { transaction: updatedTransaction, activated: true };
}

export async function sendReceiptEmail(
  transaction: PaymentTransaction,
  paymentMethod: string | null,
  amount: number
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('[BAYAR GG RECEIPT MOCK] No RESEND_API_KEY configured', transaction.order_id);
    return;
  }

  const admin = getSupabaseAdmin();
  const [{ data: profile }, { data: authUser }] = await Promise.all([
    admin
      .from('profiles')
      .select('full_name, college_email')
      .eq('id', transaction.user_id)
      .maybeSingle(),
    admin.auth.admin.getUserById(transaction.user_id),
  ]);

  const to =
    (profile as Pick<Profile, 'college_email'> | null)?.college_email ||
    authUser?.user?.email;

  if (!to) return;

  const isBoost =
    transaction.payment_type === 'project_boost' || transaction.plan_tier === 'boost';
  const isCardStyle =
    transaction.payment_type === 'card_style' || transaction.plan_tier === 'card_style';
  const planName = isBoost
    ? PRICING_CATALOG.projectBoost.name
    : isCardStyle
      ? 'Card Style & Visual FX Add-On'
      : PAID_PLANS[transaction.plan_tier === 'plus' ? 'plus' : 'pro'].planName;
  const amountLabel = formatIdr(amount);
  const methodLabel = paymentMethod === 'qris' ? 'QRIS' : paymentMethod || 'QRIS';
  const date = new Date().toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });
  const safeName = escapeHtml(profile?.full_name || 'Student');
  const safeOrderId = escapeHtml(transaction.order_id);
  const safeInvoice = escapeHtml(transaction.gateway_invoice_id || '-');
  const safeDate = escapeHtml(date);
  const safePlanName = escapeHtml(planName);
  const safeMethodLabel = escapeHtml(methodLabel);
  const safeAmountLabel = escapeHtml(amountLabel);

  const html = `
<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;background:#0b0c14;color:#f4f4f8;padding:24px;margin:0">
  <div style="max-width:560px;margin:0 auto;background:#131624;border:1px solid rgba(156,163,194,.18);border-radius:20px;overflow:hidden">
    <div style="padding:20px 24px;border-bottom:1px solid rgba(156,163,194,.18);background:#10121e">
      <h1 style="margin:0;font-size:18px;color:#ff5e3a">SkillForge</h1>
      <p style="margin:6px 0 0;font-size:12px;color:#9ca3c2">Digital payment receipt · QRIS</p>
    </div>
    <div style="padding:24px">
      <p style="margin:0 0 16px;font-size:14px;color:#f4f4f8">Halo ${safeName},</p>
      <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#9ca3c2">
        ${
          isBoost
            ? 'Pembayaran QRIS Anda telah terverifikasi dan Project Boost 7 hari sudah aktif.'
            : isCardStyle
              ? 'Pembayaran QRIS Anda telah terverifikasi dan tema kartu serta efek visual proyek sudah aktif.'
              : 'Pembayaran QRIS Anda telah terverifikasi dan membership digital sudah aktif.'
        }
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:7px 0;color:#9ca3c2">Order ID</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${safeOrderId}</td></tr>
        <tr><td style="padding:7px 0;color:#9ca3c2">Invoice</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${safeInvoice}</td></tr>
        <tr><td style="padding:7px 0;color:#9ca3c2">Tanggal</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${safeDate}</td></tr>
        <tr><td style="padding:7px 0;color:#9ca3c2">Paket</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${safePlanName}</td></tr>
        <tr><td style="padding:7px 0;color:#9ca3c2">Metode</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${safeMethodLabel}</td></tr>
        <tr><td style="padding:12px 0 0;color:#9ca3c2;border-top:1px solid rgba(156,163,194,.18)">Total</td><td style="padding:12px 0 0;text-align:right;font-size:18px;font-weight:bold;color:#fcd34d;border-top:1px solid rgba(156,163,194,.18)">${safeAmountLabel}</td></tr>
      </table>
      <p style="margin:20px 0 0;font-size:11px;line-height:1.6;color:#68708e">
        ${
          isBoost
            ? 'Project Boost berlaku 7 hari sejak pembayaran terverifikasi. Tidak ada biaya tambahan di luar harga yang tertera.'
            : isCardStyle
              ? 'Tema kartu & efek visual aktif permanen pada proyek yang dipilih. Tidak ada biaya tambahan di luar harga yang tertera.'
              : 'Membership berlaku 30 hari sejak pembayaran terverifikasi. Tidak ada biaya tambahan di luar harga yang tertera.'
        }
        Simpan email ini sebagai bukti transaksi. Bantuan: support@skillforge.my.id.
      </p>
    </div>
    <div style="padding:14px 24px;border-top:1px solid rgba(156,163,194,.18);background:#10121e;font-size:10px;color:#68708e;text-align:center">
      SkillForge (skillforge.my.id) · Digital SaaS Membership · QRIS
    </div>
  </div>
</body>
</html>`;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'SkillForge <noreply@skillforge.my.id>',
        to: [to],
        subject: `[SkillForge] Bukti Pembayaran ${transaction.order_id}`,
        html,
      }),
    });
    if (!response.ok) {
      console.error('[BAYAR GG RECEIPT EMAIL ERROR]', response.status, await response.text());
    }
  } catch (error) {
    console.error('Could not send payment receipt email:', error);
  }
}
