import { CheckCircle2, Download, Trash2, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AgentApplication, CommissionPayout, Listing } from '../types/marketplace.ts';

function parseNgn(raw: string): number {
  const num = Number(String(raw || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

interface AdminPayoutsTabProps {
  agents: AgentApplication[];
  listings: Listing[];
  payouts: CommissionPayout[];
  onCreatePayout: (payload: {
    agentUid: string;
    agentName: string;
    amountNgn: number;
    method: string;
    accountInfo: string;
    reference: string;
    note: string;
    status: 'Pending' | 'Paid';
  }) => Promise<void>;
  onMarkPayoutStatus: (payout: CommissionPayout, status: 'Pending' | 'Paid') => Promise<void>;
  onDeletePayout: (payout: CommissionPayout) => Promise<void>;
  onExportCsv: () => void;
}

export function AdminPayoutsTab({
  agents,
  listings,
  payouts,
  onCreatePayout,
  onMarkPayoutStatus,
  onDeletePayout,
  onExportCsv,
}: AdminPayoutsTabProps) {
  const acceptedAgents = useMemo(
    () => agents.filter((a) => a.status === 'Accepted' && a.uid),
    [agents]
  );

  const [selectedAgentUid, setSelectedAgentUid] = useState(acceptedAgents[0]?.uid || '');
  const [amountNgn, setAmountNgn] = useState('');
  const [method, setMethod] = useState('Opay Transfer');
  const [accountInfo, setAccountInfo] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'Pending' | 'Paid'>('Paid');
  const [saving, setSaving] = useState(false);

  const summaryByAgent = useMemo(() => {
    const map = new Map<
      string,
      { uid: string; name: string; soldCount: number; soldVolume: number; earned1Pct: number; paid: number; pending: number; owed: number }
    >();
    for (const a of acceptedAgents) {
      if (!a.uid) continue;
      const soldItems = listings.filter(
        (l) => l.sold && (l.assignedAgentUid === a.uid || l.createdByUid === a.uid)
      );
      const soldVolume = soldItems.reduce((sum, l) => sum + parseNgn(l.price), 0);
      const earned1Pct = Math.round(soldVolume * 0.01);
      const agentPayouts = payouts.filter((p) => p.agentUid === a.uid);
      const paid = agentPayouts
        .filter((p) => p.status === 'Paid')
        .reduce((sum, p) => sum + p.amountNgn, 0);
      const pending = agentPayouts
        .filter((p) => p.status === 'Pending')
        .reduce((sum, p) => sum + p.amountNgn, 0);
      map.set(a.uid, {
        uid: a.uid,
        name: a.name,
        soldCount: soldItems.length,
        soldVolume,
        earned1Pct,
        paid,
        pending,
        owed: Math.max(0, earned1Pct - paid),
      });
    }
    return Array.from(map.values());
  }, [acceptedAgents, listings, payouts]);

  const totals = useMemo(() => {
    return summaryByAgent.reduce(
      (acc, r) => ({
        earned: acc.earned + r.earned1Pct,
        paid: acc.paid + r.paid,
        owed: acc.owed + r.owed,
      }),
      { earned: 0, paid: 0, owed: 0 }
    );
  }, [summaryByAgent]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const uid = selectedAgentUid || acceptedAgents[0]?.uid || '';
    const agent = acceptedAgents.find((a) => a.uid === uid);
    const amt = Number(amountNgn);
    if (!agent || !uid || !Number.isFinite(amt) || amt <= 0) return;
    setSaving(true);
    try {
      await onCreatePayout({
        agentUid: uid,
        agentName: agent.name,
        amountNgn: amt,
        method,
        accountInfo: accountInfo.trim(),
        reference: reference.trim(),
        note: note.trim(),
        status,
      });
      setAmountNgn('');
      setReference('');
      setNote('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
            <Wallet className="h-4 w-4 text-[var(--orange)]" aria-hidden="true" />
            Agent Commission Payouts (1% Earned vs. Paid)
          </h4>
          <p className="text-xs text-[var(--muted)]">
            Auto-calculated from SOLD listings assigned to accepted agents.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onExportCsv}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Payouts CSV
        </button>
      </div>

      <div className="grid-3">
        <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3">
          <div className="text-[11px] font-bold uppercase text-[var(--muted)]">Total 1% Earned</div>
          <div className="font-mono text-lg font-black text-[var(--heading)]">
            ₦{totals.earned.toLocaleString('en-NG')}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3">
          <div className="text-[11px] font-bold uppercase text-[var(--muted)]">Total Paid Out</div>
          <div className="font-mono text-lg font-black text-emerald-600">
            ₦{totals.paid.toLocaleString('en-NG')}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3">
          <div className="text-[11px] font-bold uppercase text-[var(--muted)]">Balance Owed</div>
          <div className="font-mono text-lg font-black text-[var(--price-ink)]">
            ₦{totals.owed.toLocaleString('en-NG')}
          </div>
        </div>
      </div>

      {summaryByAgent.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-[var(--border-soft)]">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--surface-sub)] text-left text-[11px] uppercase text-[var(--muted)]">
                <th className="p-2">Agent</th>
                <th className="p-2">Sold</th>
                <th className="p-2">Volume</th>
                <th className="p-2">1% Earned</th>
                <th className="p-2">Paid</th>
                <th className="p-2">Owed</th>
              </tr>
            </thead>
            <tbody>
              {summaryByAgent.map((row) => (
                <tr key={row.uid} className="border-t border-[var(--divider)]">
                  <td className="p-2 font-bold text-[var(--heading)]">{row.name}</td>
                  <td className="p-2">{row.soldCount}</td>
                  <td className="p-2 font-mono">₦{row.soldVolume.toLocaleString('en-NG')}</td>
                  <td className="p-2 font-mono font-bold">₦{row.earned1Pct.toLocaleString('en-NG')}</td>
                  <td className="p-2 font-mono text-emerald-600">₦{row.paid.toLocaleString('en-NG')}</td>
                  <td className="p-2 font-mono font-bold text-[var(--price-ink)]">
                    ₦{row.owed.toLocaleString('en-NG')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-3.5"
      >
        <h5 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--heading)]">
          Record New Commission Payout
        </h5>
        <div className="grid-3">
          <div className="form-group">
            <label htmlFor="payoutAgent">Accepted Agent</label>
            <select
              id="payoutAgent"
              value={selectedAgentUid || acceptedAgents[0]?.uid || ''}
              onChange={(e) => setSelectedAgentUid(e.target.value)}
            >
              {acceptedAgents.length === 0 ? (
                <option value="">No accepted agents yet</option>
              ) : (
                acceptedAgents.map((a) => (
                  <option key={a.id} value={a.uid}>
                    {a.name} ({a.area})
                  </option>
                ))
              )}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="payoutAmount">Amount (₦)</label>
            <input
              id="payoutAmount"
              type="number"
              required
              min={100}
              value={amountNgn}
              onChange={(e) => setAmountNgn(e.target.value)}
              placeholder="e.g. 50000"
            />
          </div>
          <div className="form-group">
            <label htmlFor="payoutStatus">Status</label>
            <select
              id="payoutStatus"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Pending' | 'Paid')}
            >
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>
        <div className="grid-3">
          <div className="form-group">
            <label htmlFor="payoutMethod">Payment Method</label>
            <select id="payoutMethod" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="Opay Transfer">Opay Transfer</option>
              <option value="Moniepoint Transfer">Moniepoint Business Transfer</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="payoutAccount">Recipient Account / Phone</label>
            <input
              id="payoutAccount"
              value={accountInfo}
              onChange={(e) => setAccountInfo(e.target.value)}
              placeholder="e.g. Opay 080..."
            />
          </div>
          <div className="form-group">
            <label htmlFor="payoutRef">Transfer Reference</label>
            <input
              id="payoutRef"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="TXN-..."
            />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="payoutNote">Note (Optional)</label>
          <input
            id="payoutNote"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. 1% commission for Old GRA plot sale"
          />
        </div>
        <button
          type="submit"
          className="btn btn-orange btn-sm"
          disabled={saving || acceptedAgents.length === 0}
        >
          {saving ? 'Saving...' : 'Record Commission Payout'}
        </button>
      </form>

      <div className="space-y-2">
        <h5 className="text-xs font-extrabold uppercase tracking-wider text-[var(--heading)]">
          Payout History ({payouts.length})
        </h5>
        {payouts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--muted)]">
            No commission payouts recorded yet.
          </div>
        ) : (
          payouts.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-soft)] bg-[var(--card)] p-3 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong className="text-[var(--heading)]">{p.agentName}</strong>
                  <span className="font-mono font-bold text-[var(--price-ink)]">
                    ₦{p.amountNgn.toLocaleString('en-NG')}
                  </span>
                  <span
                    className={`badge ${p.status === 'Paid' ? 'badge-ok' : 'badge-warn'}`}
                    style={{ marginBottom: 0 }}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  {p.method} {p.accountInfo ? `• ${p.accountInfo}` : ''}{' '}
                  {p.reference ? `• Ref: ${p.reference}` : ''} &bull; {p.time}
                </div>
                {p.note && <div className="mt-0.5 text-[11px] text-[var(--ink)]">{p.note}</div>}
              </div>
              <div className="flex flex-wrap gap-1">
                {p.status !== 'Paid' && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => void onMarkPayoutStatus(p, 'Paid')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark Paid
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => void onDeletePayout(p)}
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
