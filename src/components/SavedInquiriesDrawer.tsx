import { useState } from 'react';
import { FavoriteRecord, InquiryRecord } from '../types/marketplace.ts';

export function SavedInquiriesDrawer({
  open,
  onClose,
  favorites,
  inquiries,
  onOpenListing,
  onRemoveFavorite,
}: {
  open: boolean;
  onClose: () => void;
  favorites: FavoriteRecord[];
  inquiries: InquiryRecord[];
  onOpenListing: (listingId: string) => void;
  onRemoveFavorite: (favoriteId: string, listingId: string) => void;
}) {
  const [tab, setTab] = useState<'favorites' | 'inquiries'>('favorites');

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(4, 23, 53, 0.58)',
        backdropFilter: 'blur(4px)',
        zIndex: 92,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved Favorites and Inquiry History"
        style={{
          width: 'min(480px, 100vw)',
          height: '100vh',
          background: 'var(--paper)',
          color: 'var(--ink)',
          borderLeft: '2.5px solid var(--orange)',
          boxShadow: '-18px 0 48px rgba(4, 23, 53, 0.34)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(110deg, #041735 0%, #0A3678 100%)',
            color: '#FFFFFF',
            padding: '0.95rem 1.2rem',
            borderBottom: '3px solid #F37A16',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.05rem' }}>
              Saved &amp; Inquiries
            </div>
            <div style={{ fontSize: '0.75rem', color: '#FDBA74', fontWeight: 600 }}>
              Bookmarked listings and buyer inquiry history
            </div>
          </div>
          <button type="button" className="btn btn-orange btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div
          style={{
            background: 'var(--card)',
            padding: '0.65rem 1rem',
            borderBottom: '1px solid var(--border-soft)',
            display: 'flex',
            gap: '0.45rem',
          }}
        >
          <button
            type="button"
            className={`tab-btn ${tab === 'favorites' ? 'active' : ''}`}
            onClick={() => setTab('favorites')}
          >
            Saved Favorites ({favorites.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'inquiries' ? 'active' : ''}`}
            onClick={() => setTab('inquiries')}
          >
            Inquiry History ({inquiries.length})
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
          {tab === 'favorites' ? (
            favorites.length === 0 ? (
              <div className="status-banner">
                No saved listings yet. Tap <strong>Save</strong> on any listing in the Explorer to bookmark it here.
              </div>
            ) : (
              favorites.map((fav) => (
                <div key={fav.id} className="chat-msg">
                  <div className="chat-meta">
                    {fav.category} &middot; {fav.location} &middot; {fav.time}
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--heading)', marginBottom: '0.2rem' }}>
                    {fav.title}
                  </div>
                  <div className="price-tag" style={{ fontSize: '0.94rem', marginBottom: '0.5rem' }}>
                    {fav.price}
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-orange btn-sm"
                      onClick={() => onOpenListing(fav.listingId)}
                    >
                      Open Listing
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onRemoveFavorite(fav.id, fav.listingId)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )
          ) : inquiries.length === 0 ? (
            <div className="status-banner">
              No inquiries logged yet. When you message via WhatsApp, Admin Chat, or submit an inquiry on a listing, it appears here.
            </div>
          ) : (
            inquiries.map((inq) => (
              <div key={inq.id} className="chat-msg">
                <div className="chat-meta">
                  {inq.channel} &middot; {inq.time} &middot;{' '}
                  <span
                    className={`badge ${
                      inq.status === 'Closed'
                        ? 'badge-ok'
                        : inq.status === 'Responded'
                        ? 'badge-cat'
                        : 'badge-warn'
                    }`}
                  >
                    {inq.status}
                  </span>
                </div>
                <div style={{ fontWeight: 700, color: 'var(--heading)' }}>
                  {inq.listingTitle} ({inq.listingPrice})
                </div>
                {inq.selectedVariant && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
                    Selected option: {inq.selectedVariant}
                  </div>
                )}
                {inq.note && (
                  <div style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>{inq.note}</div>
                )}
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
