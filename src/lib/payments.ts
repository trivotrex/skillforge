import type {
  PaymentStatus,
  PaymentTransaction,
  Profile,
  SubscriptionTier,
} from '@/types/database';
import { getSupabaseAdmin } from './supabaseAdmin';

export type PaidPlanTier = Exclude<SubscriptionTier, 'free'>;

export const PAID_PLANS: Record<
  PaidPlanTier,
  { amountIdr: number; itemName: string; planName: string; shortLabel: string }
> = {
  plus: {
    amountIdr: 32000,
    itemName: 'SkillForge Plus Membership - 30 Hari',
    planName: 'SkillForge Plus Membership',
    shortLabel: 'Plus',
  },
  pro: {
    amountIdr: 79000,
    itemName: 'SkillForge Pro Membership - 30 Hari',
    planName: 'SkillForge Pro Membership',
    shortLabel: 'Pro',
  },
};

export interface MidtransNotification {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  fraud_status?: string;
  payment_type?: string;
  transaction_id?: string;
  transaction_time?: string;
  [key: string]: unknown;
}

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isApprovedMidtrans(
  transactionStatus?: string,
  fraudStatus?: string
): boolean {
  if (transactionStatus === 'settlement') return true;
  return transactionStatus === 'capture' && fraudStatus === 'accept';
}

export function mapPaymentStatus(transactionStatus?: string): PaymentStatus {
  if (
    transactionStatus === 'settlement' ||
    transactionStatus === 'capture' ||
    transactionStatus === 'expire' ||
    transactionStatus === 'cancel' ||
    transactionStatus === 'deny' ||
    transactionStatus === 'refund'
  ) {
    return transactionStatus;
  }
  return 'pending';
}

export interface SettlementResult {
  transaction: PaymentTransaction;
  activated: boolean;
}

/**
 * Applies a Midtrans webhook/status payload idempotently. The first approved
 * notification activates the 30-day membership and sends the receipt email.
 */
export async function applyMidtransStatus(
  transaction: PaymentTransaction,
  payload: MidtransNotification
): Promise<SettlementResult> {
  const admin = getSupabaseAdmin();
  const approved = isApprovedMidtrans(payload.transaction_status, payload.fraud_status);
  const wasApproved =
    transaction.status === 'settlement' || transaction.status === 'capture';
  const nextStatus: PaymentStatus = approved
    ? payload.transaction_status === 'capture'
      ? 'capture'
      : 'settlement'
    : payload.transaction_status === 'capture' || payload.transaction_status === 'settlement'
      ? 'pending'
      : mapPaymentStatus(payload.transaction_status);

  const { data: updated, error: updateError } = await admin
    .from('payment_transactions')
    .update({
      status: nextStatus,
      payment_type: payload.payment_type ?? null,
      raw_webhook_payload: payload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', transaction.id)
    .select('*')
    .single();

  if (updateError) throw updateError;

  const updatedTransaction = updated as PaymentTransaction;
  const shouldActivate = approved && !wasApproved;

  if (!shouldActivate) {
    return { transaction: updatedTransaction, activated: false };
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const { error: profileError } = await admin
    .from('profiles')
    .update({
      subscription_tier: transaction.plan_tier,
      subscription_expires_at: expiresAt,
      subscription_updated_at: now.toISOString(),
    })
    .eq('id', transaction.user_id);

  if (profileError) throw profileError;

  const { error: projectError } = await admin
    .from('organizations_or_projects')
    .update({
      owner_tier: transaction.plan_tier,
      is_pro_highlighted: transaction.plan_tier === 'pro',
    })
    .eq('creator_id', transaction.user_id);

  if (projectError) {
    console.warn('Could not sync project tier after payment:', projectError);
  }

  await sendReceiptEmail(transaction, payload.payment_type ?? null);

  return { transaction: updatedTransaction, activated: true };
}

export async function sendReceiptEmail(
  transaction: PaymentTransaction,
  paymentType: string | null
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('[MIDTRANS RECEIPT MOCK] No RESEND_API_KEY configured', transaction.order_id);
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

  const plan = PAID_PLANS[transaction.plan_tier];
  const amount = formatIdr(transaction.amount_idr);
  const date = new Date().toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  const html = `
<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;background:#0b0c14;color:#f4f4f8;padding:24px;margin:0">
  <div style="max-width:560px;margin:0 auto;background:#131624;border:1px solid rgba(156,163,194,.18);border-radius:20px;overflow:hidden">
    <div style="padding:20px 24px;border-bottom:1px solid rgba(156,163,194,.18);background:#10121e">
      <h1 style="margin:0;font-size:18px;color:#ff5e3a">SkillForge</h1>
      <p style="margin:6px 0 0;font-size:12px;color:#9ca3c2">Bukti pembayaran digital</p>
    </div>
    <div style="padding:24px">
      <p style="margin:0 0 16px;font-size:14px;color:#f4f4f8">Halo ${profile?.full_name || 'Student'},</p>
      <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#9ca3c2">
        Pembayaran Anda telah terverifikasi dan membership digital sudah aktif.
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:7px 0;color:#9ca3c2">Order ID</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${transaction.order_id}</td></tr>
        <tr><td style="padding:7px 0;color:#9ca3c2">Tanggal</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${date}</td></tr>
        <tr><td style="padding:7px 0;color:#9ca3c2">Paket</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${plan.planName}</td></tr>
        <tr><td style="padding:7px 0;color:#9ca3c2">Metode</td><td style="padding:7px 0;text-align:right;color:#f4f4f8">${paymentType || 'Midtrans'}</td></tr>
        <tr><td style="padding:12px 0 0;color:#9ca3c2;border-top:1px solid rgba(156,163,194,.18)">Total</td><td style="padding:12px 0 0;text-align:right;font-size:18px;font-weight:bold;color:#fcd34d;border-top:1px solid rgba(156,163,194,.18)">${amount}</td></tr>
      </table>
      <p style="margin:20px 0 0;font-size:11px;line-height:1.6;color:#68708e">
        Membership berlaku 30 hari sejak pembayaran terverifikasi. Tidak ada biaya tambahan di luar harga yang tertera.
        Simpan email ini sebagai bukti transaksi. Bantuan: support@skillforge.my.id.
      </p>
    </div>
    <div style="padding:14px 24px;border-top:1px solid rgba(156,163,194,.18);background:#10121e;font-size:10px;color:#68708e;text-align:center">
      SkillForge (skillforge.my.id) · Digital SaaS Membership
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
      console.error('[MIDTRANS RECEIPT EMAIL ERROR]', response.status, await response.text());
    }
  } catch (error) {
    console.error('Could not send payment receipt email:', error);
  }
}
