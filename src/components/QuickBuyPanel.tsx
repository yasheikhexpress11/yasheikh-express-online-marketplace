import React, { useEffect, useMemo, useState } from 'react';
import { CreditCard, Minus, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { Listing } from '../types/marketplace.ts';

function extractNumericPrice(priceStr: string): number {
  const cleaned = String(priceStr || '').replace(/[^\d.]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

interface CartLine {
  listing: Listing;
  qty: number;
}

export function QuickBuyPanel({
  listings,
  onProceedToPayment,
}: {
  listings: Listing[];
  onProceedToPayment: (payload: {
    summary: string;
    totalNgn: number;
    category: string;
  }) => void;
}) {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selected, setSelected] = useState<CartLine[]>([]);

  const availableListings = useMemo(
    () => listings.filter((l) => !l.sold),
    [listings]
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return availableListings.slice(0, 6);
    return availableListings
      .filter((l) => l.title.toLowerCase().includes(q))
      .slice(0, 8);
  }, [availableListings, query]);

  const addListing = (item: Listing) => {
    setSelected((prev) => {
      const existing = prev.find((line) => line.listing.id === item.id);
      if (existing) {
        return prev.map((line) =>
          line.listing.id === item.id ? { ...line, qty: line.qty + 1 } : line
        );
      }
      return [...prev, { listing: item, qty: 1 }];
    });
    setQuery('');
    setDropdownOpen(false);
  };

  // Auto-select when typing uniquely matches an exact product title
  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return;
    const exactMatch = availableListings.find(
      (l) => l.title.trim().toLowerCase() === q
    );
    if (exactMatch) {
      addListing(exactMatch);
    }
  }, [query, availableListings]);

  const updateQty = (id: string, nextQty: number) => {
    if (nextQty <= 0) {
      setSelected((prev) => prev.filter((line) => line.listing.id !== id));
      return;
    }
    setSelected((prev) =>
      prev.map((line) => (line.listing.id === id ? { ...line, qty: Math.min(999, nextQty) } : line))
    );
  };

  const totalNgn = useMemo(
    () =>
      selected.reduce(
        (sum, line) => sum + extractNumericPrice(line.listing.price) * line.qty,
        0
      ),
    [selected]
  );

  const totalItems = useMemo(
    () => selected.reduce((sum, line) => sum + line.qty, 0),
    [selected]
  );

  const handleCheckout = () => {
    if (selected.length === 0) return;
    const summary = selected
      .map((line) => `${line.qty}× ${line.listing.title}`)
      .join(', ');
    onProceedToPayment({
      summary,
      totalNgn,
      category: selected[0].listing.category || 'Order / Item Payment',
    });
  };

  return (
    <div className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-sub)] p-3 sm:p-3.5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--heading)] sm:text-sm">
          <ShoppingBag size={15} className="text-[var(--orange)]" aria-hidden="true" />
          <span>Quick Buy &amp; Auto Calculator</span>
        </div>
        {selected.length > 0 && (
          <button
            type="button"
            onClick={() => setSelected([])}
            className="cursor-pointer border-none bg-transparent text-xs font-bold text-[var(--muted)] hover:text-red-600"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Type Product to Auto-Select */}
      <div className="relative">
        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        />
        <input
          type="text"
          value={query}
          onFocus={() => setDropdownOpen(true)}
          onBlur={() => window.setTimeout(() => setDropdownOpen(false), 160)}
          onChange={(e) => {
            setQuery(e.target.value);
            setDropdownOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && matches.length > 0) {
              e.preventDefault();
              addListing(matches[0]);
            }
          }}
          placeholder="Type product name to buy (auto-selects & calculates)..."
          aria-label="Type product name to buy"
          className="min-h-[42px] w-full rounded-xl border border-[var(--border)] bg-[var(--card)] py-2 pl-9 pr-9 text-sm text-[var(--heading)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--orange)]"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear product search"
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer border-none bg-transparent text-[var(--muted)] hover:text-[var(--heading)]"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}

        {dropdownOpen && matches.length > 0 && (
          <div
            role="listbox"
            aria-label="Matching products"
            className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-[240px] overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--card)] p-1 shadow-xl"
          >
            {matches.map((item) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={selected.some((s) => s.listing.id === item.id)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  addListing(item);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg border-none bg-transparent px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-sub)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {item.photos?.[0] ? (
                    <img
                      src={item.photos[0]}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-9 w-9 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#0A3678] text-[10px] font-bold text-white">
                      YSX
                    </span>
                  )}
                  <span className="truncate text-sm font-bold text-[var(--heading)]">
                    {item.title}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-xs font-extrabold tabular-nums text-[var(--price-ink)]">
                  {item.price}
                </span>
              </button>
            ))}
          </div>
        )}
        {dropdownOpen && query.trim() && matches.length === 0 && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-xs font-semibold text-[var(--muted)] shadow-lg">
            No matching available products found for &ldquo;{query.trim()}&rdquo;.
          </div>
        )}
      </div>

      {/* Quick 1-Tap Product Buttons */}
      {selected.length === 0 && !query.trim() && availableListings.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[var(--muted)]">Quick add:</span>
          {availableListings.slice(0, 6).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => addListing(item)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-1 text-xs font-bold text-[var(--heading)] transition-colors hover:border-[var(--orange)] hover:text-[var(--price-ink)] whitespace-nowrap"
            >
              <span className="max-w-[140px] truncate">{item.title}</span>
              <span className="font-mono text-[11px] tabular-nums text-[var(--price-ink)]">
                {item.price}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Selected Items & Live Auto-Calculated Total */}
      {selected.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {selected.map((line) => {
            const unit = extractNumericPrice(line.listing.price);
            const subTotal = unit * line.qty;
            return (
              <div
                key={line.listing.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--card)] px-2.5 py-2"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  {line.listing.photos?.[0] && (
                    <img
                      src={line.listing.photos[0]}
                      alt={line.listing.title}
                      loading="lazy"
                      decoding="async"
                      className="h-10 w-10 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-[var(--heading)] sm:text-sm">
                      {line.listing.title}
                    </div>
                    <div className="font-mono text-[11px] font-semibold text-[var(--muted)] tabular-nums">
                      {line.listing.price} each
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-sub)]">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateQty(line.listing.id, line.qty - 1)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border-none bg-transparent text-[var(--heading)]"
                    >
                      <Minus size={13} aria-hidden="true" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      aria-label={`Quantity for ${line.listing.title}`}
                      value={line.qty}
                      onChange={(e) =>
                        updateQty(line.listing.id, Math.max(1, Number(e.target.value) || 1))
                      }
                      className="w-10 border-none bg-transparent text-center text-xs font-extrabold tabular-nums text-[var(--heading)] outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => updateQty(line.listing.id, line.qty + 1)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border-none bg-transparent text-[var(--heading)]"
                    >
                      <Plus size={13} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="min-w-[82px] text-right font-mono text-xs font-extrabold tabular-nums text-[var(--price-ink)] sm:text-sm">
                    ₦{subTotal.toLocaleString('en-NG')}
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${line.listing.title}`}
                    onClick={() => updateQty(line.listing.id, 0)}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-[var(--muted)] hover:text-red-600"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0A3678] px-3.5 py-2.5 text-white">
            <div>
              <div className="text-[11px] font-semibold text-blue-100">
                Total ({totalItems} {totalItems === 1 ? 'item' : 'items'})
              </div>
              <div className="font-mono text-lg font-extrabold tabular-nums text-white">
                ₦{totalNgn.toLocaleString('en-NG')}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="btn btn-orange min-h-[42px] rounded-xl px-4 text-sm font-extrabold"
            >
              <CreditCard size={15} aria-hidden="true" />
              Proceed to Payment
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
