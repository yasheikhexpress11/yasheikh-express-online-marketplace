import React, { useEffect, useState } from 'react';
import { Check, Copy, CreditCard, Landmark, MessageSquare, Upload, X } from 'lucide-react';

export interface SimplePaymentModalProps {
  open: boolean;
  onClose: () => void;
  defaultName?: string;
  defaultEmail?: string;
  payType: string;
  setPayType: (v: string) => void;
  payPayer: string;
  setPayPayer: (v: string) => void;
  payAmount: string;
  setPayAmount: (v: string) => void;
  setPayReceiptFile: (f: File | null) => void;
  payUploading: boolean;
  payNoticeHtml: string | null;
  onSubmitManual: (e: React.FormEvent) => Promise<void>;
  payGatewayConfig: {
    paystackEnabled: boolean;
    flutterwaveEnabled: boolean;
  };
  checkoutProvider: 'paystack' | 'flutterwave';
  setCheckoutProvider: (p: 'paystack' | 'flutterwave') => void;
  checkoutEmail: string;
  setCheckoutEmail: (v: string) => void;
  checkoutAmount: string;
  setCheckoutAmount: (v: string) => void;
  checkoutPurpose: string;
  setCheckoutPurpose: (v: string) => void;
  setCheckoutName: (v: string) => void;
  checkoutBusy: boolean;
  checkoutNotice: string | null;
  checkoutUrl: string | null;
  onStartOnline: (e: React.FormEvent) => Promise<void>;
  onToast: (msg: string) => void;
  onOpenReceipt: () => void;
}

const QUICK_PURPOSES = [
  { label: 'Order / Item', value: 'Order / Item Payment' },
  { label: 'Rent', value: 'Rent Payment to Landlord' },
  { label: 'Installment', value: 'Pay in Parts (Land / House)' },
  { label: 'Other', value: 'Token / Service Payment' },
];

export function SimplePaymentModal({
  open,
  onClose,
  defaultName,
  defaultEmail,
  payType,
  setPayType,
  payPayer,
  setPayPayer,
  payAmount,
  setPayAmount,
  setPayReceiptFile,
  payUploading,
  payNoticeHtml,
  onSubmitManual,
  payGatewayConfig,
  checkoutProvider,
  setCheckoutProvider,
  checkoutEmail,
  setCheckoutEmail,
  checkoutAmount,
  setCheckoutAmount,
  setCheckoutPurpose,
  setCheckoutName,
  checkoutBusy,
  checkoutNotice,
  checkoutUrl,
  onStartOnline,
  onToast,
  onOpenReceipt,
}: SimplePaymentModalProps) {
  const [method, setMethod] = useState<'transfer' | 'online'>('transfer');
  const [copiedKey, setCopiedKey] = useState<'opay' | 'moniepoint' | null>(null);
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (!open) return;
    if (!payPayer && defaultName) setPayPayer(defaultName);
    if (!checkoutEmail && defaultEmail) setCheckoutEmail(defaultEmail);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, defaultName, defaultEmail, payPayer, checkoutEmail, setPayPayer, setCheckoutEmail, onClose]);

  if (!open) return null;

  const opayAccountNumber = '8107041096';
  const moniepointAccountNumber = '3007918111';
  const moniepointAccountName = 'GALTIMARI MUSTAPHA BUKAR';
  const onlineReady = payGatewayConfig.paystackEnabled || payGatewayConfig.flutterwaveEnabled;

  const handleCopyAccount = (key: 'opay' | 'moniepoint', value: string, label: string) => {
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopiedKey(key);
        onToast(`${label} account number copied: ${value}`);
        window.setTimeout(() => setCopiedKey(null), 1800);
      },
      () => onToast(`${label} account number: ${value}`)
    );
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Make a Payment"
      onClick={onClose}
    >
      <div
        className="modal-panel overflow-hidden"
        style={{ maxWidth: 460, padding: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 px-5 py-4 text-white"
          style={{
            background: 'linear-gradient(135deg, #06234F 0%, #0A3678 65%, #124899 100%)',
            borderBottom: '2.5px solid var(--orange)',
          }}
        >
          <div className="min-w-0">
            <h3
              className="m-0 flex items-center gap-2 text-base font-extrabold leading-tight text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <CreditCard size={17} className="text-[#FDBA74]" aria-hidden="true" />
              <span>Make a Payment</span>
            </h3>
            <p className="m-0 mt-0.5 text-xs text-slate-200">
              Verified bank transfer or instant online checkout
            </p>
          </div>
          <button
            type="button"
            aria-label="Close payment modal"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">

        {/* Simple Method Switch */}
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--surface-sub)] p-1">
          <button
            type="button"
            onClick={() => setMethod('transfer')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-none text-xs font-extrabold transition-colors ${
              method === 'transfer'
                ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm'
                : 'bg-transparent text-[var(--muted)] hover:text-[var(--heading)]'
            }`}
          >
            <Landmark size={14} aria-hidden="true" />
            Transfer
          </button>
          <button
            type="button"
            onClick={() => {
              if (!checkoutAmount && payAmount) {
                const digits = payAmount.replace(/[^\d.,]/g, '').trim();
                if (digits) setCheckoutAmount(digits);
              }
              setMethod('online');
            }}
            className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border-none text-xs font-extrabold transition-colors ${
              method === 'online'
                ? 'bg-[var(--card)] text-[var(--heading)] shadow-sm'
                : 'bg-transparent text-[var(--muted)] hover:text-[var(--heading)]'
            }`}
          >
            <CreditCard size={14} aria-hidden="true" />
            Pay Online
          </button>
        </div>

        {/* Quick Purpose Chips */}
        <div className="mb-3">
          <div className="mb-1.5 text-xs font-bold text-[var(--heading)]">
            What are you paying for?
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {QUICK_PURPOSES.map((p) => {
              const active = payType === p.value;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPayType(p.value);
                    setCheckoutPurpose(p.value);
                  }}
                  className={`min-h-[36px] cursor-pointer rounded-lg border px-2 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[var(--orange)] bg-[#FFF7ED] text-[#D9680B] dark:bg-orange-950/40 dark:text-[#FDBA74]'
                      : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted)] hover:text-[var(--heading)]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {method === 'transfer' ? (
          <form onSubmit={(e) => void onSubmitManual(e)} className="flex flex-col gap-3">
            {/* Verified Transfer Account Cards */}
            <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface-sub)]">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[var(--muted)]">
                    Moniepoint Business
                  </div>
                  <div className="font-mono text-base font-extrabold tracking-wide text-[var(--heading)] tabular-nums">
                    {moniepointAccountNumber}
                  </div>
                  <div className="text-[10.5px] font-semibold text-[var(--muted)]">
                    {moniepointAccountName}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm shrink-0"
                  onClick={() => handleCopyAccount('moniepoint', moniepointAccountNumber, 'Moniepoint Business')}
                >
                  {copiedKey === 'moniepoint' ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                  {copiedKey === 'moniepoint' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[var(--muted)]">
                    Opay
                  </div>
                  <div className="font-mono text-base font-extrabold tracking-wide text-[var(--heading)] tabular-nums">
                    {opayAccountNumber}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm shrink-0"
                  onClick={() => handleCopyAccount('opay', opayAccountNumber, 'Opay')}
                >
                  {copiedKey === 'opay' ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                  {copiedKey === 'opay' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="simplePayPayer">Your Name &amp; Phone</label>
              <input
                id="simplePayPayer"
                type="text"
                required
                value={payPayer}
                onChange={(e) => setPayPayer(e.target.value)}
                placeholder="e.g. Amina Bello - 080..."
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="simplePayAmount">Amount Sent (₦)</label>
              <input
                id="simplePayAmount"
                type="text"
                inputMode="numeric"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="e.g. 50,000"
              />
            </div>

            <label className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-sub)] px-3 py-2 text-xs font-bold text-[var(--heading)] hover:border-[var(--orange)]">
              <Upload size={14} className="text-[var(--orange)]" aria-hidden="true" />
              <span className="truncate">
                {fileName || 'Upload receipt screenshot (optional)'}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setPayReceiptFile(f);
                  setFileName(f ? f.name : '');
                }}
              />
            </label>

            <button
              type="submit"
              disabled={payUploading}
              className="btn btn-orange min-h-[44px] w-full justify-center rounded-xl text-sm font-extrabold"
            >
              {payUploading ? 'Submitting...' : 'Confirm Payment'}
            </button>

            {payNoticeHtml && <div className="status-banner">{payNoticeHtml}</div>}

            <a
              href={`https://wa.me/2348107041096?text=${encodeURIComponent(
                `Hello Yasheikh Express, I am confirming payment.\nType: ${payType}\nName/Phone: ${payPayer || '-'}\nAmount: ₦${payAmount || '-'}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm min-h-[40px] w-full justify-center rounded-xl"
            >
              <MessageSquare size={14} aria-hidden="true" />
              Confirm via WhatsApp
            </a>
          </form>
        ) : (
          <form onSubmit={(e) => void onStartOnline(e)} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCheckoutProvider('paystack')}
                className={`min-h-[38px] cursor-pointer rounded-lg border text-xs font-bold ${
                  checkoutProvider === 'paystack'
                    ? 'border-[var(--orange)] bg-[#FFF7ED] text-[#D9680B] dark:bg-orange-950/40 dark:text-[#FDBA74]'
                    : 'border-[var(--border)] bg-[var(--surface-sub)] text-[var(--heading)]'
                }`}
              >
                Paystack
              </button>
              <button
                type="button"
                onClick={() => setCheckoutProvider('flutterwave')}
                className={`min-h-[38px] cursor-pointer rounded-lg border text-xs font-bold ${
                  checkoutProvider === 'flutterwave'
                    ? 'border-[var(--orange)] bg-[#FFF7ED] text-[#D9680B] dark:bg-orange-950/40 dark:text-[#FDBA74]'
                    : 'border-[var(--border)] bg-[var(--surface-sub)] text-[var(--heading)]'
                }`}
              >
                Flutterwave
              </button>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="simpleCheckoutAmount">Amount (₦)</label>
              <input
                id="simpleCheckoutAmount"
                type="text"
                inputMode="numeric"
                required
                value={checkoutAmount}
                onChange={(e) => setCheckoutAmount(e.target.value)}
                placeholder="e.g. 50,000"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="simpleCheckoutEmail">Email for Receipt</label>
              <input
                id="simpleCheckoutEmail"
                type="email"
                required
                value={checkoutEmail}
                onChange={(e) => {
                  setCheckoutEmail(e.target.value);
                  if (payPayer) setCheckoutName(payPayer);
                }}
                placeholder="you@gmail.com"
              />
            </div>

            {!onlineReady && (
              <p className="m-0 rounded-lg bg-[var(--surface-sub)] px-3 py-2 text-[11px] text-[var(--muted)]">
                Online card checkout activates once gateway keys are added. You can use the Transfer tab right now.
              </p>
            )}

            <button
              type="submit"
              disabled={checkoutBusy}
              className="btn btn-orange min-h-[44px] w-full justify-center rounded-xl text-sm font-extrabold"
            >
              {checkoutBusy ? 'Connecting...' : 'Pay Now'}
            </button>

            {checkoutNotice && (
              <div className="status-banner" style={{ fontSize: '0.78rem' }}>
                {checkoutNotice}
                {checkoutUrl && (
                  <div style={{ marginTop: '0.45rem' }}>
                    <a
                      href={checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-orange btn-sm"
                    >
                      Continue to Secure Payment
                    </a>
                  </div>
                )}
              </div>
            )}
          </form>
        )}

        <div className="mt-3 flex items-center justify-center border-t border-[var(--border-soft)] pt-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReceipt();
            }}
            className="cursor-pointer border-none bg-transparent text-xs font-bold text-[var(--muted)] underline underline-offset-2 hover:text-[var(--orange)]"
          >
            Need a receipt or invoice instead?
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
