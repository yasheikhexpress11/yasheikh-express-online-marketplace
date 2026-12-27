import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, PlusCircle, ShieldAlert, Trash2 } from 'lucide-react';
import {
  DealMilestone,
  DealMilestoneStage,
  DisputeTicket,
  Listing,
} from '../types/marketplace.ts';

const MILESTONE_STAGES: DealMilestoneStage[] = [
  'Offer Accepted',
  'Deposit Paid',
  'Title Verified',
  'Keys/Deed Handed Over',
  'Completed',
];

export function DealMilestonesTab({
  isAdmin,
  signedIn,
  deals,
  disputes,
  listings = [],
  defaultName = '',
  defaultPhone = '',
  onCreateDeal,
  onUpdateDealStage,
  onDeleteDeal,
  onOpenDispute,
  onUpdateDispute,
  onDeleteDispute,
}: {
  isAdmin: boolean;
  signedIn: boolean;
  deals: DealMilestone[];
  disputes: DisputeTicket[];
  listings?: Listing[];
  defaultName?: string;
  defaultPhone?: string;
  onCreateDeal?: (payload: {
    listingId?: string;
    listingTitle: string;
    buyerUid: string;
    buyerName: string;
    buyerPhone: string;
    agreedAmountNgn: number;
    note: string;
  }) => Promise<boolean>;
  onUpdateDealStage?: (dealId: string, stage: DealMilestoneStage, note: string) => Promise<void>;
  onDeleteDeal?: (dealId: string) => void;
  onOpenDispute: (payload: {
    dealId?: string;
    listingTitle: string;
    openedByName: string;
    openedByPhone: string;
    reason: string;
    details: string;
  }) => Promise<boolean>;
  onUpdateDispute?: (
    disputeId: string,
    status: 'Open' | 'Under Review' | 'Resolved',
    resolutionNote: string
  ) => Promise<void>;
  onDeleteDispute?: (disputeId: string) => void;
}) {
  // Admin: New Deal form
  const [selectedListingId, setSelectedListingId] = useState('');
  const [listingTitle, setListingTitle] = useState('');
  const [buyerUid, setBuyerUid] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [agreedAmount, setAgreedAmount] = useState('');
  const [dealNote, setDealNote] = useState('');
  const [creatingDeal, setCreatingDeal] = useState(false);

  // Deal note edits
  const [stageNotes, setStageNotes] = useState<Record<string, string>>({});

  // Dispute form
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeDealId, setDisputeDealId] = useState('');
  const [disputeListingTitle, setDisputeListingTitle] = useState('');
  const [disputeName, setDisputeName] = useState(defaultName);
  const [disputePhone, setDisputePhone] = useState(defaultPhone);
  const [disputeReason, setDisputeReason] = useState('Payment / Deposit Discrepancy');
  const [disputeDetails, setDisputeDetails] = useState('');
  const [openingDispute, setOpeningDispute] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});

  const handleListingPick = (id: string) => {
    setSelectedListingId(id);
    const found = listings.find((l) => l.id === id);
    if (found) setListingTitle(found.title);
  };

  const submitDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateDeal) return;
    setCreatingDeal(true);
    try {
      const ok = await onCreateDeal({
        listingId: selectedListingId || undefined,
        listingTitle: listingTitle.trim(),
        buyerUid: buyerUid.trim(),
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        agreedAmountNgn: Number(agreedAmount.replace(/[^\d.]/g, '')) || 0,
        note: dealNote.trim(),
      });
      if (ok) {
        setSelectedListingId('');
        setListingTitle('');
        setBuyerUid('');
        setBuyerName('');
        setBuyerPhone('');
        setAgreedAmount('');
        setDealNote('');
      }
    } finally {
      setCreatingDeal(false);
    }
  };

  const submitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    setOpeningDispute(true);
    try {
      const ok = await onOpenDispute({
        dealId: disputeDealId || undefined,
        listingTitle: disputeListingTitle.trim(),
        openedByName: (disputeName || defaultName || '').trim(),
        openedByPhone: (disputePhone || defaultPhone || '').trim(),
        reason: disputeReason,
        details: disputeDetails.trim(),
      });
      if (ok) {
        setDisputeDealId('');
        setDisputeListingTitle('');
        setDisputeDetails('');
        setShowDisputeForm(false);
      }
    } finally {
      setOpeningDispute(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {/* Deal Milestone Creation (Admin Only) */}
      {isAdmin && onCreateDeal && (
        <form
          onSubmit={submitDeal}
          style={{
            padding: '0.85rem',
            borderRadius: 10,
            background: 'var(--surface-sub)',
            border: '1.5px solid var(--border)',
          }}
        >
          <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.55rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <PlusCircle size={15} aria-hidden="true" />
            Start Deal Milestone Tracker
          </h4>
          <div className="grid-2" style={{ gap: '0.5rem' }}>
            <div className="form-group">
              <label htmlFor="dealListingPick">Pick Listing (Optional)</label>
              <select
                id="dealListingPick"
                value={selectedListingId}
                onChange={(e) => handleListingPick(e.target.value)}
              >
                <option value="">-- Manual / Custom Property --</option>
                {listings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} ({l.price})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="dealTitleInput">Property / Deal Title</label>
              <input
                id="dealTitleInput"
                type="text"
                required
                value={listingTitle}
                onChange={(e) => setListingTitle(e.target.value)}
                placeholder="e.g. Plot 44 Old GRA Sale"
              />
            </div>
            <div className="form-group">
              <label htmlFor="dealBuyerUid">Buyer Account UID</label>
              <input
                id="dealBuyerUid"
                type="text"
                required
                value={buyerUid}
                onChange={(e) => setBuyerUid(e.target.value)}
                placeholder="From Users tab (so buyer sees progress)"
              />
            </div>
            <div className="form-group">
              <label htmlFor="dealAgreedAmt">Agreed Amount (₦)</label>
              <input
                id="dealAgreedAmt"
                type="number"
                min={0}
                required
                value={agreedAmount}
                onChange={(e) => setAgreedAmount(e.target.value)}
                placeholder="e.g. 12500000"
              />
            </div>
            <div className="form-group">
              <label htmlFor="dealBuyerName">Buyer Name</label>
              <input
                id="dealBuyerName"
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Buyer full name"
              />
            </div>
            <div className="form-group">
              <label htmlFor="dealBuyerPhone">Buyer Phone</label>
              <input
                id="dealBuyerPhone"
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="080..."
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="dealInitNote">Initial Escrow / Handover Note</label>
            <input
              id="dealInitNote"
              type="text"
              value={dealNote}
              onChange={(e) => setDealNote(e.target.value)}
              placeholder="e.g. Offer accepted; deposit due within 72 hours"
            />
          </div>
          <button type="submit" className="btn btn-orange btn-sm" disabled={creatingDeal}>
            {creatingDeal ? 'Creating...' : 'Create Deal Tracker'}
          </button>
        </form>
      )}

      {/* Active Deals List */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
          <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--heading)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle2 size={15} aria-hidden="true" />
            Escrow &amp; Handover Milestones ({deals.length})
          </h4>
          {signedIn && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowDisputeForm((v) => !v)}
            >
              <AlertTriangle size={13} aria-hidden="true" />
              {showDisputeForm ? 'Hide Dispute Form' : 'Open Dispute Ticket'}
            </button>
          )}
        </div>

        {deals.length === 0 ? (
          <p style={{ fontSize: '0.83rem', color: 'var(--muted)' }}>
            No deal milestone trackers active yet.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {deals.map((deal) => {
              const stageIdx = Math.max(0, MILESTONE_STAGES.indexOf(deal.stage));
              const pct = Math.round(((stageIdx + 1) / MILESTONE_STAGES.length) * 100);
              return (
                <div
                  key={deal.id}
                  style={{
                    padding: '0.8rem',
                    borderRadius: 10,
                    border: '1.5px solid var(--border)',
                    background: 'var(--card)',
                    fontSize: '0.83rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ color: 'var(--heading)', fontSize: '0.92rem' }}>
                        {deal.listingTitle}
                      </strong>
                      <div style={{ color: 'var(--muted)' }}>
                        Buyer: {deal.buyerName} ({deal.buyerPhone}) &bull; Agreed:{' '}
                        <strong style={{ color: 'var(--price-ink)' }}>
                          ₦{Number(deal.agreedAmountNgn || 0).toLocaleString()}
                        </strong>
                      </div>
                    </div>
                    <span className={`badge ${deal.stage === 'Completed' ? 'badge-ok' : 'badge-cat'}`}>
                      {deal.stage}
                    </span>
                  </div>

                  {/* Visual stepper bar */}
                  <div style={{ marginTop: '0.65rem', marginBottom: '0.45rem' }}>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 999,
                        background: 'var(--surface-sub)',
                        overflow: 'hidden',
                        border: '1px solid var(--border-soft)',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: deal.stage === 'Completed' ? 'var(--success)' : 'var(--orange)',
                          transition: 'width 0.25s ease',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.25rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                      {MILESTONE_STAGES.map((st, idx) => (
                        <span
                          key={st}
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: idx <= stageIdx ? 800 : 600,
                            color: idx <= stageIdx ? 'var(--heading)' : 'var(--muted)',
                          }}
                        >
                          {idx < stageIdx ? '✓ ' : idx === stageIdx ? '● ' : '○ '}
                          {st}
                        </span>
                      ))}
                    </div>
                  </div>

                  {deal.note && (
                    <div style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                      <strong>Latest Note:</strong> {deal.note}
                    </div>
                  )}

                  {isAdmin && onUpdateDealStage && (
                    <div style={{ marginTop: '0.6rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                      <input
                        type="text"
                        placeholder="Update note (optional)"
                        value={stageNotes[deal.id] ?? ''}
                        onChange={(e) =>
                          setStageNotes((prev) => ({ ...prev, [deal.id]: e.target.value }))
                        }
                        style={{
                          flex: '1 1 180px',
                          padding: '0.35rem 0.55rem',
                          borderRadius: 6,
                          border: '1.5px solid var(--border)',
                          background: 'var(--surface-sub)',
                          color: 'var(--heading)',
                          fontSize: '0.78rem',
                        }}
                      />
                      <select
                        value={deal.stage}
                        aria-label={`Stage for ${deal.listingTitle}`}
                        onChange={(e) =>
                          onUpdateDealStage(
                            deal.id,
                            e.target.value as DealMilestoneStage,
                            stageNotes[deal.id] ?? deal.note
                          )
                        }
                        style={{
                          padding: '0.35rem 0.5rem',
                          borderRadius: 6,
                          border: '1.5px solid var(--border)',
                          background: 'var(--surface-sub)',
                          color: 'var(--heading)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                        }}
                      >
                        {MILESTONE_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      {onDeleteDeal && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => onDeleteDeal(deal.id)}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Open Dispute Form */}
      {showDisputeForm && signedIn && (
        <form
          onSubmit={submitDispute}
          style={{
            padding: '0.85rem',
            borderRadius: 10,
            border: '1.5px solid var(--danger)',
            background: 'var(--surface-sub)',
          }}
        >
          <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--danger)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <ShieldAlert size={15} aria-hidden="true" />
            Submit Formal Dispute Ticket
          </h4>
          <div className="grid-2" style={{ gap: '0.5rem' }}>
            <div className="form-group">
              <label htmlFor="dispDeal">Related Deal (Optional)</label>
              <select
                id="dispDeal"
                value={disputeDealId}
                onChange={(e) => {
                  setDisputeDealId(e.target.value);
                  const d = deals.find((item) => item.id === e.target.value);
                  if (d) setDisputeListingTitle(d.listingTitle);
                }}
              >
                <option value="">-- General / Other Listing --</option>
                {deals.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.listingTitle}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="dispTitle">Property / Listing Title</label>
              <input
                id="dispTitle"
                type="text"
                required
                value={disputeListingTitle}
                onChange={(e) => setDisputeListingTitle(e.target.value)}
                placeholder="e.g. 3-Bedroom House Pompomari"
              />
            </div>
            <div className="form-group">
              <label htmlFor="dispName">Your Name</label>
              <input
                id="dispName"
                type="text"
                required
                value={disputeName || defaultName}
                onChange={(e) => setDisputeName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="dispPhone">Your Phone</label>
              <input
                id="dispPhone"
                type="tel"
                required
                value={disputePhone || defaultPhone}
                onChange={(e) => setDisputePhone(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="dispReason">Issue Category</label>
            <select
              id="dispReason"
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
            >
              <option value="Payment / Deposit Discrepancy">Payment / Deposit Discrepancy</option>
              <option value="Title / Document Verification Issue">Title / Document Verification Issue</option>
              <option value="Delayed Handover / Keys">Delayed Handover / Keys</option>
              <option value="Misrepresented Listing Details">Misrepresented Listing Details</option>
              <option value="Other Transaction Dispute">Other Transaction Dispute</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="dispDetails">Full Details</label>
            <textarea
              id="dispDetails"
              required
              value={disputeDetails}
              onChange={(e) => setDisputeDetails(e.target.value)}
              placeholder="Explain what happened, dates, amounts, and what resolution you request..."
            />
          </div>
          <button type="submit" className="btn btn-danger btn-sm" disabled={openingDispute}>
            {openingDispute ? 'Submitting...' : 'Submit Dispute Ticket'}
          </button>
        </form>
      )}

      {/* Dispute Tickets List */}
      <div>
        <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.45rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <AlertTriangle size={15} aria-hidden="true" />
          Dispute Resolution Tickets ({disputes.length})
        </h4>
        {disputes.length === 0 ? (
          <p style={{ fontSize: '0.83rem', color: 'var(--muted)' }}>
            No dispute tickets logged.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '0.55rem' }}>
            {disputes.map((t) => (
              <div
                key={t.id}
                style={{
                  padding: '0.75rem',
                  borderRadius: 10,
                  border: '1.5px solid var(--border)',
                  background: 'var(--surface-sub)',
                  fontSize: '0.82rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ color: 'var(--heading)' }}>
                    {t.listingTitle} — {t.reason}
                  </strong>
                  <span
                    className={`badge ${
                      t.status === 'Resolved'
                        ? 'badge-ok'
                        : t.status === 'Under Review'
                        ? 'badge-warn'
                        : 'badge-sold'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <div style={{ color: 'var(--muted)', marginTop: '0.18rem' }}>
                  Opened by: {t.openedByName} ({t.openedByPhone}) &bull; {t.time}
                </div>
                <div style={{ marginTop: '0.28rem', color: 'var(--heading)' }}>{t.details}</div>
                {t.resolutionNote && (
                  <div style={{ marginTop: '0.25rem', color: 'var(--price-ink)', fontWeight: 700 }}>
                    Admin Resolution: {t.resolutionNote}
                  </div>
                )}
                {isAdmin && onUpdateDispute && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="Write resolution note..."
                      value={resolutionNotes[t.id] ?? t.resolutionNote ?? ''}
                      onChange={(e) =>
                        setResolutionNotes((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      style={{
                        flex: '1 1 180px',
                        padding: '0.32rem 0.55rem',
                        borderRadius: 6,
                        border: '1.5px solid var(--border)',
                        background: 'var(--card)',
                        color: 'var(--heading)',
                        fontSize: '0.78rem',
                      }}
                    />
                    <select
                      value={t.status}
                      aria-label={`Dispute status for ${t.listingTitle}`}
                      onChange={(e) =>
                        onUpdateDispute(
                          t.id,
                          e.target.value as 'Open' | 'Under Review' | 'Resolved',
                          resolutionNotes[t.id] ?? t.resolutionNote ?? ''
                        )
                      }
                      style={{
                        padding: '0.32rem 0.5rem',
                        borderRadius: 6,
                        border: '1.5px solid var(--border)',
                        background: 'var(--card)',
                        color: 'var(--heading)',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                      }}
                    >
                      <option value="Open">Open</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                    {onDeleteDispute && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteDispute(t.id)}
                      >
                        <Trash2 size={12} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
