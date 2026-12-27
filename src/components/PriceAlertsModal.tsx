import React, { useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { Listing } from '../types/marketplace.ts';

export interface PriceAlertRule {
  id: string;
  category: string;
  area: string;
  maxPrice: number;
  createdAt: string;
}

const AREA_SUGGESTIONS = [
  'Any Area',
  'Old GRA',
  'New GRA',
  'Polo',
  'Pompomari',
  'Bulumkutu',
  'Galtimari',
];

export function matchAlertListings(
  alert: PriceAlertRule,
  listings: Listing[],
  parsePrice: (price: string) => number
): Listing[] {
  const areaNeedle = alert.area.trim().toLowerCase();
  return listings.filter((item) => {
    if (item.sold) return false;
    const catOk = alert.category === 'All' || item.category === alert.category;
    const areaOk =
      !areaNeedle ||
      areaNeedle === 'any area' ||
      `${item.location} ${item.title} ${item.description}`.toLowerCase().includes(areaNeedle);
    const p = parsePrice(item.price);
    const priceOk = alert.maxPrice <= 0 || p <= alert.maxPrice;
    return catOk && areaOk && priceOk;
  });
}

export function PriceAlertsModal({
  open,
  onClose,
  categories,
  alerts,
  listings,
  parsePrice,
  onAddAlert,
  onDeleteAlert,
  onOpenListing,
}: {
  open: boolean;
  onClose: () => void;
  categories: string[];
  alerts: PriceAlertRule[];
  listings: Listing[];
  parsePrice: (price: string) => number;
  onAddAlert: (rule: PriceAlertRule) => void;
  onDeleteAlert: (id: string) => void;
  onOpenListing: (item: Listing) => void;
}) {
  const [category, setCategory] = useState('All');
  const [area, setArea] = useState('Any Area');
  const [maxPriceInput, setMaxPriceInput] = useState('5000000');

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericMax = Number(maxPriceInput.replace(/[^\d.]/g, ''));
    onAddAlert({
      id: 'alt_' + Date.now(),
      category,
      area: area.trim() || 'Any Area',
      maxPrice: Number.isFinite(numericMax) && numericMax > 0 ? Math.round(numericMax) : 0,
      createdAt: new Date().toLocaleDateString('en-NG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    });
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="priceAlertsTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 660 }}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Bell size={18} aria-hidden="true" style={{ color: 'var(--orange)' }} />
            <h3 id="priceAlertsTitle">Area &amp; Price Alerts</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: '0.85rem' }}>
          Save your target Maiduguri / Borno area, category, and maximum budget. Matching listings appear automatically as soon as Admin publishes them.
        </p>

        <form onSubmit={handleSubmit} style={{ marginBottom: '1rem' }}>
          <div className="grid-3">
            <div className="form-group">
              <label htmlFor="alertCat">Category</label>
              <select
                id="alertCat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="alertArea">Target Area</label>
              <select
                id="alertArea"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              >
                {AREA_SUGGESTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="alertMax">Max Budget (₦, 0 = Any)</label>
              <input
                id="alertMax"
                type="number"
                min="0"
                step="50000"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-orange btn-sm">
            <Plus size={13} aria-hidden="true" />
            Save Price Alert
          </button>
        </form>

        <div>
          <h4
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              color: 'var(--heading)',
              fontSize: '0.92rem',
              marginBottom: '0.5rem',
            }}
          >
            Your Active Alerts ({alerts.length})
          </h4>
          {alerts.length === 0 ? (
            <div className="status-banner">
              No price alerts yet. Create one above to track new land, house, vehicle, electronics, or fashion listings under your budget.
            </div>
          ) : (
            alerts.map((alert) => {
              const matches = matchAlertListings(alert, listings, parsePrice);
              return (
                <div key={alert.id} className="chat-msg">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div className="chat-meta">
                        Created {alert.createdAt} &middot;{' '}
                        <span
                          className={`badge ${matches.length > 0 ? 'badge-ok' : 'badge-cat'}`}
                        >
                          {matches.length} Match{matches.length === 1 ? '' : 'es'}
                        </span>
                      </div>
                      <strong style={{ color: 'var(--heading)' }}>
                        {alert.category} &middot; {alert.area}
                      </strong>{' '}
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--price-ink)' }}>
                        {alert.maxPrice > 0
                          ? `≤ ₦${alert.maxPrice.toLocaleString('en-NG')}`
                          : 'Any Budget'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label="Delete alert"
                      onClick={() => onDeleteAlert(alert.id)}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                  {matches.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.5rem' }}>
                      {matches.slice(0, 4).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          className="btn btn-navy btn-sm"
                          onClick={() => {
                            onClose();
                            onOpenListing(m);
                          }}
                        >
                          {m.title} ({m.price})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
