import { Scale, Trash2 } from 'lucide-react';
import { Listing } from '../types/marketplace.ts';
import { OfficialLogoSvg } from './OfficialLogoSvg.tsx';

export function CompareListingsModal({
  open,
  onClose,
  items,
  distanceFor,
  onRemove,
  onClear,
  onOpenDetail,
}: {
  open: boolean;
  onClose: () => void;
  items: Listing[];
  distanceFor: (item: Listing) => string | null;
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenDetail: (item: Listing) => void;
}) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compareTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 880 }}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Scale size={18} aria-hidden="true" style={{ color: 'var(--orange)' }} />
            <h3 id="compareTitle">Compare Listings Side by Side ({items.length}/3)</h3>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {items.length > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={onClear}>
                <Trash2 size={13} aria-hidden="true" />
                Clear All
              </button>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="status-banner">
            No listings selected yet. Click <strong>Compare</strong> on up to 3 listings in the Explorer to compare price, location, distance, sizes/colors, and assigned agent side by side.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${items.length}, minmax(220px, 1fr))`,
                gap: '0.85rem',
              }}
            >
              {items.map((item) => {
                const dist = distanceFor(item);
                return (
                  <div
                    key={item.id}
                    style={{
                      border: '1px solid var(--border-soft)',
                      borderRadius: 10,
                      background: 'var(--surface-sub)',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      {item.photos?.[0] ? (
                        <img
                          src={item.photos[0]}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          style={{
                            width: '100%',
                            aspectRatio: '4 / 3',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            aspectRatio: '4 / 3',
                            background: 'linear-gradient(135deg, #041735 0%, #0A3678 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <OfficialLogoSvg size={60} />
                        </div>
                      )}
                      <div style={{ padding: '0.8rem' }}>
                        <span className="badge badge-cat">{item.category}</span>
                        {item.sold && <span className="badge badge-sold">SOLD</span>}
                        <h4
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '0.96rem',
                            fontWeight: 700,
                            color: 'var(--heading)',
                            marginBottom: '0.2rem',
                          }}
                        >
                          {item.title}
                        </h4>
                        <div className="price-tag">{item.price}</div>
                        <dl
                          style={{
                            fontSize: '0.8rem',
                            marginTop: '0.5rem',
                            display: 'grid',
                            gap: '0.32rem',
                          }}
                        >
                          <div>
                            <dt style={{ color: 'var(--muted)', fontWeight: 700 }}>Location</dt>
                            <dd style={{ margin: 0 }}>{item.location}</dd>
                          </div>
                          {dist && (
                            <div>
                              <dt style={{ color: 'var(--muted)', fontWeight: 700 }}>GPS Distance</dt>
                              <dd style={{ margin: 0 }}>{dist}</dd>
                            </div>
                          )}
                          {item.brand && (
                            <div>
                              <dt style={{ color: 'var(--muted)', fontWeight: 700 }}>Brand</dt>
                              <dd style={{ margin: 0 }}>{item.brand}</dd>
                            </div>
                          )}
                          {item.sizes && item.sizes.length > 0 && (
                            <div>
                              <dt style={{ color: 'var(--muted)', fontWeight: 700 }}>Sizes</dt>
                              <dd style={{ margin: 0 }}>{item.sizes.join(', ')}</dd>
                            </div>
                          )}
                          {item.colors && item.colors.length > 0 && (
                            <div>
                              <dt style={{ color: 'var(--muted)', fontWeight: 700 }}>Colors</dt>
                              <dd style={{ margin: 0 }}>{item.colors.join(', ')}</dd>
                            </div>
                          )}
                          <div>
                            <dt style={{ color: 'var(--muted)', fontWeight: 700 }}>Agent</dt>
                            <dd style={{ margin: 0 }}>{item.assignedAgentName || 'Admin Direct'}</dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--muted)', fontWeight: 700 }}>Photos</dt>
                            <dd style={{ margin: 0 }}>{item.photos?.length || 0}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                    <div style={{ padding: '0 0.8rem 0.8rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-orange btn-sm"
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() => {
                          onClose();
                          onOpenDetail(item);
                        }}
                      >
                        View / Buy
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onRemove(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
