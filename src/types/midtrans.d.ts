interface SnapPayResult {
  order_id?: string;
  transaction_status?: string;
  status_code?: string;
  status_message?: string;
  transaction_id?: string;
  payment_type?: string;
  [key: string]: unknown;
}

interface SnapPayOptions {
  onSuccess?: (result?: SnapPayResult) => void;
  onPending?: (result?: SnapPayResult) => void;
  onError?: (result?: SnapPayResult) => void;
  onClose?: () => void;
}

interface SnapClient {
  pay: (token: string, options?: SnapPayOptions) => void;
}

interface Window {
  snap?: SnapClient;
}
