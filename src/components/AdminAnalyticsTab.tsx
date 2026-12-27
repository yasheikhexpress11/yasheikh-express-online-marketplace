import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Download,
  Percent,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  AgentActivityRecord,
  AgentApplication,
  Listing,
  PaymentNotice,
} from '../types/marketplace.ts';
import { downloadCsv } from '../lib/csvExport.ts';

function parseNaira(raw?: string | number): number {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : 0;
  if (!raw) return 0;
  const digits = String(raw).replace(/[^\d.]/g, '');
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function fmtNgn(n: number): string {
  return `₦${Math.round(n).toLocaleString('en-NG')}`;
}

function fmtCompact(n: number): string {
  if (n >= 1_000_000_000) return `₦${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₦${(n / 1_000).toFixed(0)}k`;
  return `₦${Math.round(n)}`;
}

function monthKeyFromDate(raw?: string): string {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function buildLast6Months(): Array<{ key: string; label: string }> {
  const out: Array<{ key: string; label: string }> = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short' });
    out.push({ key, label });
  }
  return out;
}

export function AdminAnalyticsTab({
  listings,
  payments,
  agents,
  agentActivities,
}: {
  listings: Listing[];
  payments: PaymentNotice[];
  agents: AgentApplication[];
  agentActivities: AgentActivityRecord[];
}) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const stats = useMemo(() => {
    const months = buildLast6Months();
    const bucketMap = new Map<
      string,
      { key: string; label: string; sales: number; rent: number; commission: number }
    >(
      months.map((m) => [m.key, { ...m, sales: 0, rent: 0, commission: 0 }])
    );

    let totalSoldVolume = 0;
    let totalRentCollected = 0;
    let totalVerifiedPayments = 0;
    const categoryTotals = new Map<string, { count: number; sold: number; value: number }>();

    for (const l of listings) {
      const priceVal = parseNaira(l.price);
      const catEntry = categoryTotals.get(l.category) || { count: 0, sold: 0, value: 0 };
      catEntry.count += 1;
      if (l.sold) {
        catEntry.sold += 1;
        catEntry.value += priceVal;
        if (l.category === 'Houses for Rent') {
          totalRentCollected += priceVal;
        } else {
          totalSoldVolume += priceVal;
        }
        const mk = monthKeyFromDate(l.createdAt);
        const bucket = bucketMap.get(mk) || bucketMap.get(months[months.length - 1].key);
        if (bucket) {
          if (l.category === 'Houses for Rent') {
            bucket.rent += priceVal;
          } else {
            bucket.sales += priceVal;
          }
          bucket.commission += priceVal * 0.01;
        }
      }
      categoryTotals.set(l.category, catEntry);
    }

    for (const p of payments) {
      if (p.status !== 'Verified') continue;
      const amt = p.paidAmount && p.paidAmount > 0 ? p.paidAmount : parseNaira(p.amount);
      totalVerifiedPayments += amt;
      const isRent = p.type.toLowerCase().includes('rent');
      const mk = monthKeyFromDate(p.time);
      const bucket = bucketMap.get(mk) || bucketMap.get(months[months.length - 1].key);
      if (isRent) {
        totalRentCollected += amt;
        if (bucket) bucket.rent += amt;
      } else {
        totalSoldVolume += amt;
        if (bucket) bucket.sales += amt;
      }
      if (bucket) bucket.commission += amt * 0.01;
    }

    const totalCommission = (totalSoldVolume + totalRentCollected) * 0.01;
    const monthlySeries = months.map((m) => bucketMap.get(m.key)!);
    const maxBarValue = Math.max(
      1,
      ...monthlySeries.map((m) => Math.max(m.sales, m.rent))
    );
    const maxCommValue = Math.max(1, ...monthlySeries.map((m) => m.commission));

    const agentRanking = agents
      .map((a) => {
        const aUid = a.uid || a.id;
        const posted = listings.filter(
          (l) => l.assignedAgentUid === aUid || l.createdByUid === aUid
        );
        const soldItems = posted.filter((l) => l.sold);
        const soldValue = soldItems.reduce((sum, l) => sum + parseNaira(l.price), 0);
        const events = agentActivities.filter((ev) => ev.agentUid === aUid).length;
        const score = soldItems.length * 10 + posted.length * 3 + events;
        return {
          id: a.id,
          name: a.name,
          area: a.area,
          verified: Boolean(a.verifiedBadge),
          postedCount: posted.length,
          soldCount: soldItems.length,
          soldValue,
          commission: soldValue * 0.01,
          events,
          score,
        };
      })
      .sort((a, b) => b.soldValue - a.soldValue || b.score - a.score)
      .slice(0, 6);

    const maxAgentScore = Math.max(
      1,
      ...agentRanking.map((a) => (a.soldValue > 0 ? a.soldValue : a.score))
    );

    const categories = Array.from(categoryTotals.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.count - a.count);

    return {
      totalSoldVolume,
      totalRentCollected,
      totalVerifiedPayments,
      totalCommission,
      soldListingsCount: listings.filter((l) => l.sold).length,
      verifiedPaymentsCount: payments.filter((p) => p.status === 'Verified').length,
      monthlySeries,
      maxBarValue,
      maxCommValue,
      agentRanking,
      maxAgentScore,
      categories,
    };
  }, [listings, payments, agents, agentActivities]);

  function handleExportCsv() {
    downloadCsv(
      `yasheikh-analytics-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Month', 'Sales Volume (NGN)', 'Rent Collected (NGN)', '1% Commission (NGN)'],
      stats.monthlySeries.map((m) => [
        m.key,
        Math.round(m.sales),
        Math.round(m.rent),
        Math.round(m.commission),
      ])
    );
  }

  const activePoint = hoveredMonth
    ? stats.monthlySeries.find((m) => m.key === hoveredMonth)
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--heading)]">
            <BarChart3 size={16} aria-hidden="true" className="text-[var(--orange)]" />
            Revenue, Rent &amp; Sales Analytics (Live)
          </h4>
          <p className="text-xs text-[var(--muted)]">
            Calculated live from SOLD listings, verified payment notices, and 1% marketplace commission.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={handleExportCsv}
        >
          <Download size={13} aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]">
            <TrendingUp size={13} className="text-[var(--orange)]" aria-hidden="true" />
            Sales Volume
          </div>
          <div className="mt-1 text-lg font-black text-[var(--heading)]">
            {fmtCompact(stats.totalSoldVolume)}
          </div>
          <div className="text-[0.7rem] text-[var(--muted)]">
            {stats.soldListingsCount} SOLD listing(s)
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]">
            <Wallet size={13} className="text-sky-600" aria-hidden="true" />
            Rent Collected
          </div>
          <div className="mt-1 text-lg font-black text-[var(--heading)]">
            {fmtCompact(stats.totalRentCollected)}
          </div>
          <div className="text-[0.7rem] text-[var(--muted)]">
            Rent listings &amp; verified rent
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]">
            <Percent size={13} className="text-emerald-600" aria-hidden="true" />
            1% Commission
          </div>
          <div className="mt-1 text-lg font-black text-emerald-700 dark:text-emerald-400">
            {fmtNgn(stats.totalCommission)}
          </div>
          <div className="text-[0.7rem] text-[var(--muted)]">
            Earned on total volume
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-sub)] p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]">
            <Award size={13} className="text-amber-600" aria-hidden="true" />
            Verified Payments
          </div>
          <div className="mt-1 text-lg font-black text-[var(--heading)]">
            {fmtCompact(stats.totalVerifiedPayments)}
          </div>
          <div className="text-[0.7rem] text-[var(--muted)]">
            {stats.verifiedPaymentsCount} verified notice(s)
          </div>
        </div>
      </div>

      {/* MONTHLY SALES & RENT BAR CHART */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold uppercase tracking-wide text-[var(--heading)]">
            Monthly Sales vs. Rent Collected (Last 6 Months)
          </div>
          <div className="flex items-center gap-3 text-[0.72rem] font-bold">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#F37A16]" />
              Sales
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0A3678]" />
              Rent
            </span>
          </div>
        </div>

        {activePoint && (
          <div className="mb-2 rounded-md border border-[var(--border)] bg-[var(--surface-sub)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)]">
            <strong>{activePoint.key}:</strong> Sales {fmtNgn(activePoint.sales)} &bull; Rent{' '}
            {fmtNgn(activePoint.rent)} &bull; 1% Fee {fmtNgn(activePoint.commission)}
          </div>
        )}

        <svg
          viewBox="0 0 600 185"
          className="h-44 w-full"
          role="img"
          aria-label="Monthly sales and rent collected bar chart"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const y = 148 - frac * 124;
            return (
              <g key={frac}>
                <line
                  x1="46"
                  x2="588"
                  y1={y}
                  y2={y}
                  stroke="#CBD5E1"
                  strokeDasharray={frac === 0 ? undefined : '3 3'}
                  strokeWidth="1"
                  opacity="0.55"
                />
                <text
                  x="42"
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="#64748B"
                  fontWeight="600"
                >
                  {fmtCompact(stats.maxBarValue * frac)}
                </text>
              </g>
            );
          })}
          {stats.monthlySeries.map((m, idx) => {
            const groupX = 72 + idx * 86;
            const salesH = Math.max(
              m.sales > 0 ? 4 : 1,
              (m.sales / stats.maxBarValue) * 124
            );
            const rentH = Math.max(
              m.rent > 0 ? 4 : 1,
              (m.rent / stats.maxBarValue) * 124
            );
            return (
              <g
                key={m.key}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredMonth(m.key)}
                onMouseLeave={() => setHoveredMonth(null)}
              >
                <rect
                  x={groupX - 24}
                  y={148 - salesH}
                  width="22"
                  height={salesH}
                  rx="3"
                  fill="#F37A16"
                  opacity={hoveredMonth && hoveredMonth !== m.key ? 0.45 : 1}
                />
                <rect
                  x={groupX + 2}
                  y={148 - rentH}
                  width="22"
                  height={rentH}
                  rx="3"
                  fill="#0A3678"
                  opacity={hoveredMonth && hoveredMonth !== m.key ? 0.45 : 1}
                />
                <text
                  x={groupX}
                  y="168"
                  textAnchor="middle"
                  fontSize="11"
                  fill="#475569"
                  fontWeight="700"
                >
                  {m.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 1% COMMISSION TREND + TOP AGENTS */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5">
          <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--heading)]">
            1% Commission Earned Trend
          </div>
          <svg
            viewBox="0 0 360 140"
            className="h-36 w-full"
            role="img"
            aria-label="1 percent commission earned line chart"
          >
            <defs>
              <linearGradient id="ysxCommFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#15803D" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#15803D" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {(() => {
              const pts = stats.monthlySeries.map((m, i) => {
                const x = 32 + i * 60;
                const y = 108 - (m.commission / stats.maxCommValue) * 86;
                return { ...m, x, y };
              });
              const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
              const areaPath = `${linePath} L${pts[pts.length - 1].x},108 L${pts[0].x},108 Z`;
              return (
                <>
                  <line x1="20" x2="346" y1="108" y2="108" stroke="#CBD5E1" strokeWidth="1" />
                  <path d={areaPath} fill="url(#ysxCommFill)" />
                  <path d={linePath} fill="none" stroke="#15803D" strokeWidth="2.5" />
                  {pts.map((p) => (
                    <g key={p.key}>
                      <circle cx={p.x} cy={p.y} r="4" fill="#FFFFFF" stroke="#15803D" strokeWidth="2" />
                      <text x={p.x} y="126" textAnchor="middle" fontSize="10" fill="#475569" fontWeight="700">
                        {p.label}
                      </text>
                      {p.commission > 0 && (
                        <text x={p.x} y={Math.max(12, p.y - 8)} textAnchor="middle" fontSize="8.5" fill="#15803D" fontWeight="700">
                          {fmtCompact(p.commission)}
                        </text>
                      )}
                    </g>
                  ))}
                </>
              );
            })()}
          </svg>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5">
          <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--heading)]">
            Top-Performing Agents
          </div>
          {stats.agentRanking.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--muted)]">
              Registered agents and sales rankings will appear here automatically.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.agentRanking.map((ag, idx) => {
                const metric = ag.soldValue > 0 ? ag.soldValue : ag.score;
                const pct = Math.max(6, Math.round((metric / stats.maxAgentScore) * 100));
                return (
                  <div key={ag.id}>
                    <div className="mb-0.5 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-bold text-[var(--heading)]">
                        #{idx + 1} {ag.name} {ag.verified ? '✓' : ''}
                      </span>
                      <span className="shrink-0 font-semibold text-[var(--muted)]">
                        {ag.soldCount} sold &bull; {ag.postedCount} posted
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                      <div
                        className="h-full rounded-full bg-[#F37A16]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-0.5 flex justify-between text-[0.68rem] text-[var(--muted)]">
                      <span>{ag.area}</span>
                      <span>
                        {ag.soldValue > 0
                          ? `${fmtCompact(ag.soldValue)} (${fmtCompact(ag.commission)} fee)`
                          : `${ag.events} activity event(s)`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CATEGORY BREAKDOWN */}
      {stats.categories.length > 0 && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-3.5">
          <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--heading)]">
            Listings by Category
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stats.categories.map((cat) => (
              <div
                key={cat.name}
                className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface-sub)] px-3 py-2 text-xs"
              >
                <div>
                  <div className="font-bold text-[var(--heading)]">{cat.name}</div>
                  <div className="text-[0.7rem] text-[var(--muted)]">
                    {cat.sold} sold &bull; {fmtCompact(cat.value)}
                  </div>
                </div>
                <span className="badge badge-cat" style={{ margin: 0 }}>
                  {cat.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
