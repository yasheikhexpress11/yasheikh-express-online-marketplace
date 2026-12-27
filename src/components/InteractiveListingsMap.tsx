import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin, ShieldCheck, Star } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Listing } from '../types/marketplace.ts';

interface AreaHub {
  name: string;
  lat: number;
  lng: number;
  zoom: number;
}

const MAIDUGURI_HUBS: AreaHub[] = [
  { name: 'All Maiduguri', lat: 11.8333, lng: 13.15, zoom: 12 },
  { name: 'Old GRA', lat: 11.8367, lng: 13.1494, zoom: 14 },
  { name: 'New GRA', lat: 11.8058, lng: 13.1642, zoom: 14 },
  { name: 'Polo', lat: 11.8165, lng: 13.1489, zoom: 14 },
  { name: 'Pompomari', lat: 11.8492, lng: 13.1128, zoom: 14 },
  { name: 'Bulumkutu', lat: 11.8415, lng: 13.0955, zoom: 14 },
  { name: 'Galtimari', lat: 11.8255, lng: 13.1695, zoom: 14 },
  { name: 'Bolori', lat: 11.862, lng: 13.1425, zoom: 14 },
  { name: 'Gwange', lat: 11.834, lng: 13.175, zoom: 14 },
  { name: 'Custom', lat: 11.8435, lng: 13.184, zoom: 14 },
  { name: 'Jere', lat: 11.855, lng: 13.205, zoom: 13 },
];

function deterministicOffset(seed: string): [number, number] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 10000;
  }
  const latOff = ((hash % 97) / 97 - 0.5) * 0.011;
  const lngOff = ((((hash * 7) % 89) / 89) - 0.5) * 0.011;
  return [latOff, lngOff];
}

function resolveCoords(item: Listing): [number, number] {
  if (typeof item.lat === 'number' && typeof item.lng === 'number' && Number.isFinite(item.lat) && Number.isFinite(item.lng)) {
    return [item.lat, item.lng];
  }
  const loc = (item.location || '').toLowerCase();
  const matchedHub = MAIDUGURI_HUBS.slice(1).find((h) => loc.includes(h.name.toLowerCase()));
  const base = matchedHub || MAIDUGURI_HUBS[0];
  const [latOff, lngOff] = deterministicOffset(item.id + item.title);
  return [base.lat + latOff, base.lng + lngOff];
}

function compactPrice(price: string): string {
  const digits = Number(String(price || '').replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(digits) || digits <= 0) return price.slice(0, 12) || 'View';
  if (digits >= 1_000_000_000) return `₦${(digits / 1_000_000_000).toFixed(1)}B`;
  if (digits >= 1_000_000) return `₦${(digits / 1_000_000).toFixed(1)}M`;
  if (digits >= 1_000) return `₦${Math.round(digits / 1_000)}K`;
  return `₦${digits.toLocaleString('en-NG')}`;
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface InteractiveListingsMapProps {
  listings: Listing[];
  userCoords: { lat: number; lng: number } | null;
  onRequestGps: () => void;
  onOpenListing: (listing: Listing) => void;
}

export function InteractiveListingsMap({
  listings,
  userCoords,
  onRequestGps,
  onOpenListing,
}: InteractiveListingsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const [selectedHub, setSelectedHub] = useState('All Maiduguri');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const pinnedListings = useMemo(
    () =>
      listings.map((item) => ({
        item,
        coords: resolveCoords(item),
      })),
    [listings]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [11.8333, 13.15],
      zoom: 12,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = markersRef.current;
    if (!map || !group) return;
    group.clearLayers();

    for (const { item, coords } of pinnedListings) {
      const cls = `ysx-map-pin ${item.featured ? 'featured' : ''} ${item.sold ? 'sold' : ''}`;
      const badgeSymbol = item.titleVerified ? '✓ ' : item.featured ? '★ ' : '';
      const icon = L.divIcon({
        className: '',
        html: `<div class="${cls}">${escapeHtml(badgeSymbol + compactPrice(item.price))}</div>`,
        iconSize: [0, 0],
        iconAnchor: [34, 14],
      });

      const marker = L.marker(coords, { icon });
      const thumb = item.photos?.[0]
        ? `<img src="${escapeHtml(item.photos[0])}" alt="" style="width:100%;height:96px;object-fit:cover;border-radius:6px;margin-bottom:6px;display:block;" />`
        : '';
      const verifiedTag = item.titleVerified
        ? `<span style="display:inline-block;background:#DCFCE7;color:#15803D;font-size:10px;font-weight:800;padding:1px 6px;border-radius:4px;margin-left:4px;">VERIFIED TITLE</span>`
        : '';
      const featuredTag = item.featured
        ? `<span style="display:inline-block;background:#FEF3C7;color:#92400E;font-size:10px;font-weight:800;padding:1px 6px;border-radius:4px;margin-left:4px;">FEATURED</span>`
        : '';
      const popupHtml = `
        <div style="min-width:190px;max-width:225px;font-family:inherit;">
          ${thumb}
          <div style="font-size:11px;font-weight:700;opacity:.85;margin-bottom:2px;">
            ${escapeHtml(item.category)}${verifiedTag}${featuredTag}
          </div>
          <div style="font-weight:800;font-size:13px;line-height:1.25;margin-bottom:2px;">
            ${escapeHtml(item.title)}
          </div>
          <div style="color:#D9680B;font-weight:800;font-size:13px;margin-bottom:2px;">
            ${escapeHtml(item.price)}
          </div>
          <div style="font-size:11px;opacity:.8;margin-bottom:8px;">
            ${escapeHtml(item.location)}
          </div>
          <button type="button" data-ysx-open="${escapeHtml(item.id)}"
            style="width:100%;background:#0A3678;color:#fff;border:none;border-radius:6px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;">
            View Full Listing
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => setSelectedId(item.id));
      marker.on('popupopen', (ev) => {
        const el = ev.popup.getElement();
        const btn = el?.querySelector('[data-ysx-open]') as HTMLButtonElement | null;
        if (btn) {
          btn.onclick = () => onOpenListing(item);
        }
      });
      marker.addTo(group);
    }

    if (userCoords) {
      const gpsIcon = L.divIcon({
        className: '',
        html: `<div style="width:16px;height:16px;border-radius:999px;background:#2563EB;border:3px solid #fff;box-shadow:0 0 0 4px rgba(37,99,235,0.28);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([userCoords.lat, userCoords.lng], { icon: gpsIcon })
        .bindPopup('<strong>Your GPS Location</strong>')
        .addTo(group);
    }
  }, [pinnedListings, userCoords, onOpenListing]);

  const jumpToHub = (hub: AreaHub) => {
    setSelectedHub(hub.name);
    mapRef.current?.setView([hub.lat, hub.lng], hub.zoom, { animate: true });
  };

  const focusListing = (item: Listing, coords: [number, number]) => {
    setSelectedId(item.id);
    mapRef.current?.setView(coords, 15, { animate: true });
  };

  return (
    <div>
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        {MAIDUGURI_HUBS.map((hub) => (
          <button
            key={hub.name}
            type="button"
            className={`cat-chip ${selectedHub === hub.name ? 'active' : ''}`}
            style={{ padding: '0.28rem 0.62rem', fontSize: '0.74rem' }}
            onClick={() => jumpToHub(hub)}
          >
            {hub.name}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-outline btn-sm ml-auto"
          onClick={() => {
            onRequestGps();
            if (userCoords && mapRef.current) {
              mapRef.current.setView([userCoords.lat, userCoords.lng], 14, { animate: true });
            }
          }}
        >
          <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
          My GPS Pin
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_240px]">
        <div
          ref={containerRef}
          className="h-[340px] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-sub)]"
          style={{ zIndex: 1 }}
          aria-label="Interactive Maiduguri Listings Map"
        />

        <div className="max-h-[340px] overflow-y-auto rounded-xl border border-[var(--border-soft)] bg-[var(--surface-sub)] p-2">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--heading)]">
              Map Pins ({pinnedListings.length})
            </span>
          </div>
          {pinnedListings.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--muted)]">
              <MapPin className="mx-auto mb-1.5 h-5 w-5 text-[var(--orange)]" aria-hidden="true" />
              No listings pinned yet. Posted listings automatically appear in Old GRA, New GRA, Polo, Pompomari, and Bulumkutu.
            </div>
          ) : (
            <div className="space-y-1.5">
              {pinnedListings.map(({ item, coords }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => focusListing(item, coords)}
                  className={`w-full rounded-lg border p-2 text-left transition ${
                    selectedId === item.id
                      ? 'border-[var(--orange)] bg-[var(--surface-hover)]'
                      : 'border-[var(--border-soft)] bg-[var(--card)] hover:border-[var(--orange)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-[11px] font-extrabold text-[var(--heading)]">
                      {item.title}
                    </span>
                    <span className="flex shrink-0 items-center gap-0.5">
                      {item.featured && <Star className="h-3 w-3 text-[var(--orange)]" aria-hidden="true" />}
                      {item.titleVerified && <ShieldCheck className="h-3 w-3 text-emerald-600" aria-hidden="true" />}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] font-bold text-[var(--price-ink)]">
                    {item.price}
                  </div>
                  <div className="truncate text-[10px] text-[var(--muted)]">{item.location}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#0A3678]" /> Standard listing
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F37A16]" /> Featured (★)
        </span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3 w-3 text-emerald-600" aria-hidden="true" /> Verified Title (✓)
        </span>
        <span className="ml-auto">Map tiles cached offline automatically as you browse.</span>
      </div>
    </div>
  );
}
