import { Handshake, X } from 'lucide-react';
import { useState } from 'react';
import type { Listing } from '../types/marketplace.ts';

interface MakeOfferModalProps {
  open: boolean;
  listing: Listing | null;
  defaultName: string;
  defaultPhone: string;
  onClose: () => void;
  onSubmitOffer: (payload: {
    listing: Listing;
    buyerName: string;
    buyerPhone: string;
    offerAmountNgn: number;
    paymentPlan: 'Outright' | 'Installment' | 'Rent';
    note: string;
  }) => Promise<void>;
}

export function MakeOfferModal({
  open,
  listing,
  defaultName,
  defaultPhone,
  onClose,
  onSubmitOffer,
}: MakeOfferModalProps) {
  const [buyerName, setBuyerName] = useState(defaultName);
  const [buyerPhone, setBuyerPhone] = useState(defaultPhone);
  const [offerAmount, setOfferAmount] = useState('');
  const [paymentPlan, setPaymentPlan] = useState<'Outright' | 'Installment' | 'Rent'>('Outright');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open || !listing) return null;

  const askingNum = Number(String(listing.price || '').replace(/[^0-9.]/g, '')) || 0;
  const offerNum = Number(String(offerAmount || '').replace(/[^0-9.]/g, '')) || 0;
  const onePctFee = offerNum > 0 ? Math.round(offerNum * 0.01) : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!listing || offerNum <= 0) return;
    setSubmitting(true);
    try {
      await onSubmitOffer({
        listing,
        buyerName: (buyerName || defaultName).trim(),
        buyerPhone: (buyerPhone || defaultPhone).trim(),
        offerAmountNgn: offerNum,
        paymentPlan,
        note: note.trim(),
      });
      setOfferAmount('');
      setNote('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Make a Formal Offer"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-panel" style={{ maxWidth: 480 }}>
        <div className="modal-head">
          <div className="flex items-center gap-2">
            <Handshake className="h-5 w-5 text-[var(--orange)]" aria-hidden="true" />
            <div>
              <h3>Make a Formal Price Offer</h3>
              <p className="text-xs text-[var(--muted)]">{listing.title}</p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>

        <div className="mb-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-[var(--muted)]">Listed Price:</span>
            <strong className="font-mono text-[var(--price-ink)]">{listing.price}</strong>
          </div>
          <div className="mt-1 flex justify-between gap-2">
            <span className="text-[var(--muted)]">Location:</span>
            <strong className="text-[var(--heading)]">{listing.location}</strong>
          </div>
          {offerNum > 0 && askingNum > 0 && (
            <div className="mt-1 flex justify-between gap-2 border-t border-[var(--divider)] pt-1">
              <span className="text-[var(--muted)]">Difference vs Asking:</span>
              <strong className={offerNum >= askingNum ? 'text-emerald-600' : 'text-[var(--orange)]'}>
                {offerNum >= askingNum ? '+' : '-'}₦{Math.abs(offerNum - askingNum).toLocaleString('en-NG')} (
                {Math.round(((offerNum - askingNum) / askingNum) * 100)}%)
              </strong>
            </div>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="offerBuyerName">Your Full Name</label>
              <input
                id="offerBuyerName"
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g. Ibrahim Musa"
              />
            </div>
            <div className="form-group">
              <label htmlFor="offerBuyerPhone">Phone / WhatsApp</label>
              <input
                id="offerBuyerPhone"
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="080..."
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="offerAmountNgn">Your Offer Amount (₦)</label>
              <input
                id="offerAmountNgn"
                type="number"
                required
                min={1000}
                step={500}
                value={offerAmount}
                onChange={(e) => setOfferAmount(e.target.value)}
                placeholder={askingNum > 0 ? String(Math.round(askingNum * 0.9)) : '5000000'}
              />
            </div>
            <div className="form-group">
              <label htmlFor="offerPlan">Payment Plan</label>
              <select
                id="offerPlan"
                value={paymentPlan}
                onChange={(e) => setPaymentPlan(e.target.value as 'Outright' | 'Installment' | 'Rent')}
              >
                <option value="Outright">Outright Payment</option>
                <option value="Installment">Installment (Pay in Parts)</option>
                <option value="Rent">Rent / Lease</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="offerNote">Offer Terms / Message (Optional)</label>
            <textarea
              id="offerNote"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Ready to inspect this Friday and pay deposit via Opay/bank transfer."
            />
          </div>

          {onePctFee > 0 && (
            <div className="status-banner" style={{ marginBottom: '0.75rem' }}>
              Estimated 1% Yasheikh Express facilitation fee on ₦{offerNum.toLocaleString('en-NG')}:{' '}
              <strong>₦{onePctFee.toLocaleString('en-NG')}</strong>.
            </div>
          )}

          <button type="submit" className="btn btn-orange" style={{ width: '100%', justifyContent: 'center' }} disabled={submitting}>
            <Handshake className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Submitting Offer...' : 'Submit Formal Offer'}
          </button>
        </form>
      </div>
    </div>
  );
}
