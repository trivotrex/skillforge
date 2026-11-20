-- Allow Plus -> Pro upgrade transactions (Rp 10.000) in payment_transactions.
ALTER TABLE public.payment_transactions
  DROP CONSTRAINT IF EXISTS payment_transactions_amount_idr_check;

ALTER TABLE public.payment_transactions
  ADD CONSTRAINT payment_transactions_amount_idr_check
  CHECK (amount_idr IN (10000, 15000, 25000));
