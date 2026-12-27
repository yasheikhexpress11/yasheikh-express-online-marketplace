import React, { useState } from 'react';
import { Award, Copy, Gift, Share2 } from 'lucide-react';
import { ReferralRecord } from '../types/marketplace.ts';

export function ReferralRewardsCard({
  isAdmin,
  userUid,
  referrals,
  onCopyLink,
  onAwardBonus,
}: {
  isAdmin: boolean;
  userUid?: string;
  referrals: ReferralRecord[];
  onCopyLink: (url: string) => void;
  onAwardBonus?: (
    referral: ReferralRecord,
    tokens: number,
    nextStatus: 'Joined' | 'Deal Closed'
  ) => Promise<void>;
}) {
  const [tokenInputs, setTokenInputs] = useState<Record<string, string>>({});
  const [awardingId, setAwardingId] = useState<string | null>(null);

  const personalCode = userUid
    ? `YSX-${userUid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`
    : '';
  const inviteUrl =
    typeof window !== 'undefined' && personalCode
      ? `${window.location.origin}${window.location.pathname}?ref=${personalCode}`
      : '';

  const myReferrals = isAdmin
    ? referrals
    : referrals.filter((r) => r.referrerUid === userUid || r.referredUid === userUid);

  const joinedCount = myReferrals.filter((r) => isAdmin || r.referrerUid === userUid).length;
  const closedCount = myReferrals.filter(
    (r) => (isAdmin || r.referrerUid === userUid) && r.status === 'Deal Closed'
  ).length;
  const earnedTokens = myReferrals
    .filter((r) => (isAdmin || r.referrerUid === userUid) && r.rewarded)
    .reduce((sum, r) => sum + (Number(r.rewardTokens) || 0), 0);

  const handleAward = async (r: ReferralRecord, nextStatus: 'Joined' | 'Deal Closed') => {
    if (!onAwardBonus) return;
    const raw = tokenInputs[r.id] ?? (nextStatus === 'Deal Closed' ? '10' : '2');
    const amount = Math.max(1, Math.round(Number(raw) || 1));
    setAwardingId(r.id);
    try {
      await onAwardBonus(r, amount, nextStatus);
    } finally {
      setAwardingId(null);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      {!isAdmin && userUid && (
        <div
          style={{
            padding: '0.85rem',
            borderRadius: 10,
            border: '1.5px solid var(--orange)',
            background: 'var(--surface-sub)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 800, color: 'var(--heading)', marginBottom: '0.35rem' }}>
            <Gift size={16} color="#F37A16" aria-hidden="true" />
            Your Personal Referral Code:{' '}
            <code style={{ color: 'var(--price-ink)' }}>{personalCode}</code>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: '0.55rem' }}>
            Invite friends to join Yasheikh Express using your link. When they register or close a
            property deal, Admin credits bonus <strong>YasheikhExpress Tokens</strong> directly to
            your Token Wallet.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            <button
              type="button"
              className="btn btn-orange btn-sm"
              onClick={() => onCopyLink(inviteUrl)}
            >
              <Copy size={13} aria-hidden="true" />
              Copy Invite Link
            </button>
            <a
              className="btn btn-outline btn-sm"
              href={`https://wa.me/?text=${encodeURIComponent(
                `Join me on Yasheikh Express Online Marketplace (Maiduguri & Borno State) for verified land, houses, rentals & vehicles: ${inviteUrl}`
              )}`}
              target="_blank"
              rel="noopener"
            >
              <Share2 size={13} aria-hidden="true" />
              Share on WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Summary metrics */}
      <div className="grid-3" style={{ gap: '0.55rem' }}>
        <div
          style={{
            padding: '0.65rem',
            borderRadius: 8,
            border: '1.5px solid var(--border)',
            background: 'var(--card)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--heading)' }}>
            {joinedCount}
          </div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>
            Friends Joined
          </div>
        </div>
        <div
          style={{
            padding: '0.65rem',
            borderRadius: 8,
            border: '1.5px solid var(--border)',
            background: 'var(--card)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--heading)' }}>
            {closedCount}
          </div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>
            Deals Closed
          </div>
        </div>
        <div
          style={{
            padding: '0.65rem',
            borderRadius: 8,
            border: '1.5px solid var(--border)',
            background: 'var(--card)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--price-ink)' }}>
            {earnedTokens}
          </div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>
            Tokens {isAdmin ? 'Awarded' : 'Earned'}
          </div>
        </div>
      </div>

      {/* Referral log */}
      {myReferrals.length === 0 ? (
        <p style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
          No referral records yet. Share your invite link to start earning YasheikhExpress Tokens.
        </p>
      ) : (
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {myReferrals.map((r) => (
            <div
              key={r.id}
              style={{
                padding: '0.7rem',
                borderRadius: 8,
                border: '1.5px solid var(--border)',
                background: 'var(--surface-sub)',
                fontSize: '0.82rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                <strong style={{ color: 'var(--heading)' }}>
                  {r.referredName} <span style={{ color: 'var(--muted)', fontWeight: 600 }}>via</span>{' '}
                  {r.referrerName} ({r.referralCode})
                </strong>
                <span className={`badge ${r.rewarded ? 'badge-ok' : 'badge-warn'}`}>
                  {r.rewarded ? `Awarded +${r.rewardTokens} Tokens` : r.status}
                </span>
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: '0.18rem' }}>
                Status: {r.status} &bull; {r.time}
              </div>

              {isAdmin && onAwardBonus && !r.rewarded && (
                <div style={{ marginTop: '0.45rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    aria-label={`Bonus tokens for ${r.referrerName}`}
                    value={tokenInputs[r.id] ?? '2'}
                    onChange={(e) =>
                      setTokenInputs((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    style={{
                      width: 82,
                      padding: '0.3rem 0.45rem',
                      borderRadius: 6,
                      border: '1.5px solid var(--border)',
                      background: 'var(--card)',
                      color: 'var(--heading)',
                      fontSize: '0.78rem',
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={awardingId === r.id}
                    onClick={() => handleAward(r, 'Joined')}
                  >
                    <Award size={12} aria-hidden="true" />
                    Award Signup Bonus
                  </button>
                  <button
                    type="button"
                    className="btn btn-orange btn-sm"
                    disabled={awardingId === r.id}
                    onClick={() => handleAward(r, 'Deal Closed')}
                  >
                    Mark Deal Closed &amp; Award
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
