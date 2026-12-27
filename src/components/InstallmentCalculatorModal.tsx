import { useEffect, useMemo, useState } from 'react';
import { Calculator, Calendar, MessageCircle, Wallet } from 'lucide-react';

type Frequency = 'monthly' | 'quarterly' | 'weekly';

interface InstallmentCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  initialPrice?: number;
  initialTitle?: string;
  onPrefillPayment: (summary: { type: string; amountText: string }) => void;
}

function formatNaira(value: number): string {
  const safe = Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
  return `₦${safe.toLocaleString('en-NG')}`;
}

function addPeriod(base: Date, frequency: Frequency, step: number): Date {
  const d = new Date(base.getTime());
  if (frequency === 'weekly') {
    d.setDate(d.getDate() + step * 7);
  } else if (frequency === 'quarterly') {
    d.setMonth(d.getMonth() + step * 3);
  } else {
    d.setMonth(d.getMonth() + step);
  }
  return d;
}

export function InstallmentCalculatorModal({
  open,
  onClose,
  initialPrice,
  initialTitle,
  onPrefillPayment,
}: InstallmentCalculatorModalProps) {
  const [label, setLabel] = useState(initialTitle || 'Land Plot / Property Plan');
  const [priceInput, setPriceInput] = useState(
    initialPrice && initialPrice > 0 ? String(Math.round(initialPrice)) : '2500000'
  );
  const [downPct, setDownPct] = useState(30);
  const [months, setMonths] = useState(12);
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [feePct, setFeePct] = useState(0);
  const [planCategory, setPlanCategory] = useState<'installment' | 'rent'>('installment');

  useEffect(() => {
    if (!open) return;
    if (initialTitle) {
      setLabel(initialTitle);
    }
    if (initialPrice && initialPrice > 0) {
      setPriceInput(String(Math.round(initialPrice)));
    }
  }, [open, initialPrice, initialTitle]);

  const calc = useMemo(() => {
    const rawPrice = Number(priceInput.replace(/[^\d.]/g, ''));
    const totalPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : 0;
    const feeAmount = totalPrice * (Math.max(0, feePct) / 100);
    const grandTotal = totalPrice + feeAmount;
    const effectiveDownPct = planCategory === 'rent' ? 0 : Math.min(90, Math.max(0, downPct));
    const downPayment = grandTotal * (effectiveDownPct / 100);
    const balance = Math.max(0, grandTotal - downPayment);

    let count = months;
    if (frequency === 'quarterly') {
      count = Math.max(1, Math.round(months / 3));
    } else if (frequency === 'weekly') {
      count = Math.max(1, Math.round((months * 52) / 12));
    }

    const perInstallment = count > 0 ? balance / count : balance;
    const today = new Date();
    const previewCount = Math.min(count, 6);
    const schedule = Array.from({ length: previewCount }, (_, idx) => ({
      number: idx + 1,
      dueDate: addPeriod(today, frequency, idx + 1).toLocaleDateString('en-NG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      amount: perInstallment,
    }));

    return {
      totalPrice,
      feeAmount,
      grandTotal,
      downPayment,
      balance,
      count,
      perInstallment,
      schedule,
    };
  }, [priceInput, downPct, months, frequency, feePct, planCategory]);

  if (!open) return null;

  const freqLabel =
    frequency === 'monthly' ? 'Month' : frequency === 'quarterly' ? 'Quarter' : 'Week';

  const whatsappMessage = [
    `Assalamu Alaikum Yasheikh Express, I'd like to request this ${
      planCategory === 'rent' ? 'Rent Schedule' : 'Installment Plan'
    }:`,
    `Item: ${label.trim() || 'Marketplace Listing'}`,
    `Total Price: ${formatNaira(calc.totalPrice)}${
      feePct > 0 ? ` (+${feePct}% fee = ${formatNaira(calc.grandTotal)})` : ''
    }`,
    planCategory === 'installment' ? `Down Payment (${downPct}%): ${formatNaira(calc.downPayment)}` : null,
    `Balance: ${formatNaira(calc.balance)}`,
    `Schedule: ${calc.count} ${freqLabel}(s) × ${formatNaira(calc.perInstallment)} / ${freqLabel}`,
    `Wallets: Opay 8107041096 | Moniepoint Business 3007918111 (GALTIMARI MUSTAPHA BUKAR)`,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="installmentCalcTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 660 }}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calculator size={18} aria-hidden="true" style={{ color: 'var(--orange)' }} />
            <h3 id="installmentCalcTitle">Installment &amp; Rent Payment Calculator</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          <button
            type="button"
            className={`tab-btn ${planCategory === 'installment' ? 'active' : ''}`}
            onClick={() => setPlanCategory('installment')}
          >
            Pay in Parts (Land / House / Vehicle)
          </button>
          <button
            type="button"
            className={`tab-btn ${planCategory === 'rent' ? 'active' : ''}`}
            onClick={() => setPlanCategory('rent')}
          >
            Rent Payment Split
          </button>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label htmlFor="calcLabel">Listing or Plan Name</label>
            <input
              id="calcLabel"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. 2 Plots at Old GRA"
            />
          </div>
          <div className="form-group">
            <label htmlFor="calcPrice">Total Price (₦)</label>
            <input
              id="calcPrice"
              type="number"
              min="0"
              step="5000"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="e.g. 2500000"
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>
        </div>

        <div className="grid-3">
          {planCategory === 'installment' && (
            <div className="form-group">
              <label htmlFor="calcDown">Down Payment: {downPct}%</label>
              <input
                id="calcDown"
                type="range"
                min="10"
                max="80"
                step="5"
                value={downPct}
                onChange={(e) => setDownPct(Number(e.target.value))}
                style={{ padding: 0 }}
              />
              <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                {[20, 30, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`tab-btn ${downPct === pct ? 'active' : ''}`}
                    style={{ padding: '0.18rem 0.45rem', fontSize: '0.7rem' }}
                    onClick={() => setDownPct(pct)}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="calcMonths">Duration</label>
            <select
              id="calcMonths"
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
            >
              <option value={3}>3 Months</option>
              <option value={6}>6 Months</option>
              <option value={12}>12 Months (1 Year)</option>
              <option value={18}>18 Months</option>
              <option value={24}>24 Months (2 Years)</option>
              <option value={36}>36 Months (3 Years)</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="calcFreq">Payment Frequency</label>
            <select
              id="calcFreq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as Frequency)}
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="calcFee">Admin / Service Fee (%)</label>
            <input
              id="calcFee"
              type="number"
              min="0"
              max="30"
              step="0.5"
              value={feePct}
              onChange={(e) => setFeePct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
              style={{ fontFamily: 'var(--font-mono)' }}
            />
          </div>
        </div>

        {/* SUMMARY BREAKDOWN */}
        <div
          style={{
            background: 'var(--surface-sub)',
            border: '1px solid var(--border-soft)',
            borderRadius: 10,
            padding: '0.95rem',
            marginBottom: '0.95rem',
          }}
        >
          <div className="grid-3" style={{ gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                {planCategory === 'rent' ? 'Total Rent' : `Down Payment (${downPct}%)`}
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1.12rem',
                  fontWeight: 700,
                  color: 'var(--heading)',
                }}
              >
                {formatNaira(planCategory === 'rent' ? calc.grandTotal : calc.downPayment)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                Balance to Spread
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1.12rem',
                  fontWeight: 700,
                  color: 'var(--heading)',
                }}
              >
                {formatNaira(calc.balance)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                Per {freqLabel} ({calc.count}×)
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1.18rem',
                  fontWeight: 800,
                  color: 'var(--price-ink)',
                }}
              >
                {formatNaira(calc.perInstallment)}
              </div>
            </div>
          </div>
          {feePct > 0 && (
            <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: '0.55rem' }}>
              Includes {feePct}% service fee ({formatNaira(calc.feeAmount)}). Grand total: {formatNaira(calc.grandTotal)}.
            </div>
          )}
        </div>

        {/* UPCOMING SCHEDULE PREVIEW */}
        <div style={{ marginBottom: '1rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              color: 'var(--heading)',
              marginBottom: '0.45rem',
            }}
          >
            <Calendar size={14} aria-hidden="true" />
            <span>
              Upcoming Payment Schedule{' '}
              {calc.count > calc.schedule.length
                ? `(First ${calc.schedule.length} of ${calc.count})`
                : `(${calc.count} total)`}
            </span>
          </div>
          <div
            style={{
              border: '1px solid var(--divider)',
              borderRadius: 8,
              overflow: 'hidden',
            }}
          >
            {calc.schedule.map((row, idx) => (
              <div
                key={row.number}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.45rem 0.75rem',
                  background: idx % 2 === 0 ? 'var(--card)' : 'var(--surface-sub)',
                  borderBottom:
                    idx < calc.schedule.length - 1 ? '1px solid var(--divider)' : 'none',
                  fontSize: '0.82rem',
                }}
              >
                <span>
                  <strong style={{ color: 'var(--heading)' }}>Payment #{row.number}</strong>
                  <span style={{ color: 'var(--muted)' }}> &middot; Due {row.dueDate}</span>
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--price-ink)' }}>
                  {formatNaira(row.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ACTIONS */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() => {
              const firstPay =
                planCategory === 'rent' ? calc.perInstallment : calc.downPayment;
              onPrefillPayment({
                type:
                  planCategory === 'rent'
                    ? 'Rent Payment to Landlord'
                    : 'Pay in Parts (Land / House)',
                amountText: `${formatNaira(firstPay)} (${
                  planCategory === 'rent' ? '1st rent split' : `${downPct}% down payment`
                } for ${label.trim() || 'listing'}) via Opay 8107041096 / Moniepoint Business 3007918111`,
              });
              onClose();
            }}
          >
            <Wallet size={13} aria-hidden="true" />
            Pre-fill Payment Notice
          </button>
          <a
            className="btn btn-navy btn-sm"
            href={`https://wa.me/2348107041096?text=${encodeURIComponent(whatsappMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={13} aria-hidden="true" />
            Send Plan on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
