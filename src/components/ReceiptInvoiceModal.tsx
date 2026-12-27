import { useEffect, useState } from 'react';
import { MessageCircle, Printer, Receipt } from 'lucide-react';
import { OfficialLogoSvg } from './OfficialLogoSvg.tsx';

export interface ReceiptPrefill {
  mode?: 'Receipt' | 'Invoice';
  payer?: string;
  phone?: string;
  item?: string;
  amount?: string;
  wallet?: string;
  ref?: string;
  status?: 'PAID' | 'PENDING' | 'DUE';
}

function generateRef(mode: 'Receipt' | 'Invoice'): string {
  const prefix = mode === 'Receipt' ? 'YSX-RCP' : 'YSX-INV';
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${stamp}-${rand}`;
}

export function ReceiptInvoiceModal({
  open,
  onClose,
  prefill,
}: {
  open: boolean;
  onClose: () => void;
  prefill?: ReceiptPrefill | null;
}) {
  const [mode, setMode] = useState<'Receipt' | 'Invoice'>('Receipt');
  const [refNo, setRefNo] = useState(() => generateRef('Receipt'));
  const [issueDate, setIssueDate] = useState(() =>
    new Date().toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
  );
  const [payer, setPayer] = useState('');
  const [phone, setPhone] = useState('');
  const [item, setItem] = useState('Land Plot / Property Installment');
  const [amount, setAmount] = useState('₦250,000');
  const [wallet, setWallet] = useState('Opay (8107041096) / Moniepoint Business (3007918111)');
  const [status, setStatus] = useState<'PAID' | 'PENDING' | 'DUE'>('PAID');
  const [notes, setNotes] = useState('Thank you for doing business with Yasheikh Express.');

  useEffect(() => {
    if (!open) return;
    const nextMode = prefill?.mode || 'Receipt';
    setMode(nextMode);
    setRefNo(prefill?.ref || generateRef(nextMode));
    setIssueDate(
      new Date().toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
    );
    if (prefill?.payer !== undefined) setPayer(prefill.payer);
    if (prefill?.phone !== undefined) setPhone(prefill.phone);
    if (prefill?.item !== undefined) setItem(prefill.item);
    if (prefill?.amount !== undefined) setAmount(prefill.amount);
    if (prefill?.wallet !== undefined) setWallet(prefill.wallet);
    if (prefill?.status) {
      setStatus(prefill.status);
    } else {
      setStatus(nextMode === 'Receipt' ? 'PAID' : 'DUE');
    }
  }, [open, prefill]);

  if (!open) return null;

  const waText = [
    `YASHEIKH EXPRESS — ${mode.toUpperCase()}`,
    `Ref: ${refNo}`,
    `Date: ${issueDate}`,
    `Payer: ${payer || 'Valued Customer'}${phone ? ` (${phone})` : ''}`,
    `Item / Purpose: ${item || 'Marketplace Transaction'}`,
    `Amount: ${amount || '₦0'}`,
    `Method: ${wallet}`,
    `Status: ${status}`,
    notes ? `Note: ${notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      className="modal-backdrop ysx-no-print-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receiptGenTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 720 }}>
        <div className="modal-head ysx-no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Receipt size={18} aria-hidden="true" style={{ color: 'var(--orange)' }} />
            <h3 id="receiptGenTitle">Payment Receipt &amp; Invoice Generator</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {/* CONTROLS (HIDDEN WHEN PRINTING) */}
        <div className="ysx-no-print" style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <button
              type="button"
              className={`tab-btn ${mode === 'Receipt' ? 'active' : ''}`}
              onClick={() => {
                setMode('Receipt');
                setStatus('PAID');
                setRefNo(generateRef('Receipt'));
              }}
            >
              Payment Receipt
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'Invoice' ? 'active' : ''}`}
              onClick={() => {
                setMode('Invoice');
                setStatus('DUE');
                setRefNo(generateRef('Invoice'));
              }}
            >
              Invoice / Quote
            </button>
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label htmlFor="rcpPayer">Customer / Payer Name</label>
              <input
                id="rcpPayer"
                type="text"
                value={payer}
                onChange={(e) => setPayer(e.target.value)}
                placeholder="e.g. Amina Bello"
              />
            </div>
            <div className="form-group">
              <label htmlFor="rcpPhone">Phone Number</label>
              <input
                id="rcpPhone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 080..."
              />
            </div>
            <div className="form-group">
              <label htmlFor="rcpStatus">Status</label>
              <select
                id="rcpStatus"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'PAID' | 'PENDING' | 'DUE')}
              >
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
                <option value="DUE">DUE</option>
              </select>
            </div>
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label htmlFor="rcpItem">Item / Purpose</label>
              <input
                id="rcpItem"
                type="text"
                value={item}
                onChange={(e) => setItem(e.target.value)}
                placeholder="e.g. 2 Plots at Old GRA"
              />
            </div>
            <div className="form-group">
              <label htmlFor="rcpAmount">Amount (₦)</label>
              <input
                id="rcpAmount"
                type="text"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. ₦250,000"
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </div>
            <div className="form-group">
              <label htmlFor="rcpWallet">Payment Wallet / Method</label>
              <input
                id="rcpWallet"
                type="text"
                value={wallet}
                onChange={(e) => setWallet(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="rcpNotes">Footer Note</label>
            <input
              id="rcpNotes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        {/* PRINTABLE DOCUMENT PREVIEW */}
        <article className="ysx-print-receipt">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              paddingBottom: '0.85rem',
              borderBottom: '2px solid #F37A16',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
              <OfficialLogoSvg size={44} />
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: '1.12rem',
                    color: '#0A3678',
                    letterSpacing: '0.02em',
                  }}
                >
                  YASHEIKH EXPRESS
                </div>
                <div style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 600 }}>
                  Maiduguri &amp; Borno State &middot; 08107041096 / 09122772006
                </div>
                <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                  yasheikhexpress@gmail.com
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '1rem',
                  textTransform: 'uppercase',
                  color: '#0A3678',
                  letterSpacing: '0.06em',
                }}
              >
                {mode}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#334155' }}>
                {refNo}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#475569' }}>{issueDate}</div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.75rem',
              marginBottom: '1rem',
              fontSize: '0.84rem',
              color: '#0F172A',
            }}
          >
            <div>
              <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                {mode === 'Receipt' ? 'Received From' : 'Billed To'}
              </div>
              <div style={{ fontWeight: 700 }}>{payer.trim() || 'Valued Customer'}</div>
              {phone && <div style={{ color: '#475569' }}>{phone}</div>}
            </div>
            <div>
              <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                Payment Method
              </div>
              <div style={{ fontWeight: 600 }}>{wallet}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                Status
              </div>
              <span
                style={{
                  display: 'inline-block',
                  marginTop: '0.15rem',
                  padding: '0.14rem 0.55rem',
                  borderRadius: 5,
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  background:
                    status === 'PAID'
                      ? '#DCFCE7'
                      : status === 'PENDING'
                      ? '#FEF3C7'
                      : '#FEE2E2',
                  color:
                    status === 'PAID'
                      ? '#15803D'
                      : status === 'PENDING'
                      ? '#92400E'
                      : '#B91C1C',
                }}
              >
                {status}
              </span>
            </div>
          </div>

          <div
            style={{
              border: '1px solid #CBD5E1',
              borderRadius: 8,
              overflow: 'hidden',
              marginBottom: '1rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.5rem 0.8rem',
                background: '#0A3678',
                color: '#FFFFFF',
                fontSize: '0.76rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <span>Description</span>
              <span>Amount</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 0.8rem',
                background: '#FFFFFF',
                color: '#0F172A',
                fontSize: '0.88rem',
              }}
            >
              <span>{item.trim() || 'Marketplace Payment'}</span>
              <strong
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1.05rem',
                  color: '#C25A06',
                }}
              >
                {amount.trim() || '₦0'}
              </strong>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '0.75rem',
              fontSize: '0.76rem',
              color: '#475569',
              paddingTop: '0.5rem',
            }}
          >
            <div style={{ maxWidth: 340 }}>{notes}</div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ borderTop: '1px solid #94A3B8', paddingTop: '0.25rem', minWidth: 180, fontWeight: 700, color: '#0A3678' }}>
                Mustapha Bukar Galtimari
              </div>
              <div>Founder / Admin &middot; Yasheikh Express</div>
            </div>
          </div>
        </article>

        {/* ACTIONS (HIDDEN WHEN PRINTING) */}
        <div
          className="ysx-no-print"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.9rem' }}
        >
          <button
            type="button"
            className="btn btn-orange btn-sm"
            onClick={() => window.print()}
          >
            <Printer size={13} aria-hidden="true" />
            Print / Save PDF
          </button>
          <a
            className="btn btn-navy btn-sm"
            href={`https://wa.me/2348107041096?text=${encodeURIComponent(waText)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={13} aria-hidden="true" />
            Send Copy on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
