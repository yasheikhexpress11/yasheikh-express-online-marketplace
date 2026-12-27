import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Listing } from '../../types/marketplace.ts';

interface LatLngPoint {
  lat: number;
  lng: number;
}

interface PolylineHandle {
  setMap: (map: unknown) => void;
  getMap: () => unknown;
  setOptions: (opts: {
    strokeColor: string;
    strokeOpacity: number;
    strokeWeight: number;
  }) => void;
}

interface ComputedRoute {
  createPolylines: () => PolylineHandle[];
  viewport?: unknown;
  distanceMeters?: number;
  durationMillis?: number;
}

interface RoutesLibraryTyped {
  Route: {
    computeRoutes: (req: {
      origin: LatLngPoint;
      destination: LatLngPoint;
      travelMode: 'DRIVING';
      fields: string[];
    }) => Promise<{ routes?: ComputedRoute[] }>;
  };
}

interface PlacePredictionTyped {
  placeId?: string;
  text: { text: string };
  toPlace: () => {
    fetchFields: (opts: { fields: string[] }) => Promise<void>;
    displayName?: string;
    formattedAddress?: string;
    location?: { lat: () => number; lng: () => number };
    viewport?: unknown;
  };
}

interface SuggestionItem {
  placePrediction?: PlacePredictionTyped;
}

interface PlacesLibraryTyped {
  AutocompleteSessionToken: new () => object;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions: (req: {
      input: string;
      locationBias: { center: LatLngPoint; radius: number };
      sessionToken: object;
    }) => Promise<{ suggestions: SuggestionItem[] }>;
  };
}

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const MAIDUGURI_CENTER: LatLngPoint = { lat: 11.8311, lng: 13.151 };

const MAIDUGURI_HUBS = [
  { id: 'hub-old-gra', name: 'Old GRA, Maiduguri', lat: 11.8367, lng: 13.1494 },
  { id: 'hub-new-gra', name: 'New GRA, Maiduguri', lat: 11.8058, lng: 13.1642 },
  { id: 'hub-polo', name: 'Polo District, Maiduguri', lat: 11.8256, lng: 13.1332 },
  { id: 'hub-pompomari', name: 'Pompomari, Maiduguri', lat: 11.8492, lng: 13.1128 },
  { id: 'hub-bulumkutu', name: 'Bulumkutu, Maiduguri', lat: 11.8414, lng: 13.0953 },
];

function checkQuotaError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function HubMarker({
  title,
  position,
  isListing,
  subtitle,
  onSelectForRoute,
}: {
  title: string;
  position: LatLngPoint;
  isListing?: boolean;
  subtitle?: string;
  onSelectForRoute: (dest: { name: string; pos: LatLngPoint }) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={title}
        onClick={() => setOpen(true)}
      >
        <Pin
          background={isListing ? '#F37A16' : '#0A3678'}
          borderColor="#FFFFFF"
          glyphColor="#FFFFFF"
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={240}
          onCloseClick={() => setOpen(false)}
        >
          <div style={{ fontSize: '0.82rem', color: '#0F172A' }}>
            <strong style={{ color: '#0A3678' }}>{title}</strong>
            {subtitle && <div style={{ margin: '0.2rem 0' }}>{subtitle}</div>}
            <button
              type="button"
              className="btn btn-orange btn-sm"
              style={{ marginTop: '0.35rem' }}
              onClick={() => {
                onSelectForRoute({ name: title, pos: position });
                setOpen(false);
              }}
            >
              Directions Here
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function RouteRenderer({
  origin,
  destination,
  onMetrics,
}: {
  origin: LatLngPoint;
  destination: LatLngPoint | null;
  onMetrics: (info: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as RoutesLibraryTyped | null;
  const polylinesRef = useRef<PolylineHandle[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<{ routes?: ComputedRoute[] }>;
  } | null>(null);
  const onMetricsRef = useRef(onMetrics);
  onMetricsRef.current = onMetrics;

  const originLat = origin.lat;
  const originLng = origin.lng;
  const destLat = destination?.lat ?? null;
  const destLng = destination?.lng ?? null;

  useEffect(() => {
    if (!routesLib || !map || destLat === null || destLng === null) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      return;
    }

    const requestKey = `${originLat},${originLng}->${destLat},${destLng}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: Promise<{ routes?: ComputedRoute[] }>;
    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      activePromise = routesLib.Route.computeRoutes({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        const route = routes?.[0];
        if (!route) {
          onMetricsRef.current('No driving route found.');
          return;
        }
        const lines = route.createPolylines();
        lines.forEach((pl) => {
          pl.setOptions({ strokeColor: '#F37A16', strokeOpacity: 1.0, strokeWeight: 5 });
          pl.setMap(map);
        });
        polylinesRef.current = lines;
        if (route.viewport) map.fitBounds(route.viewport as never);
        const km = route.distanceMeters ? (route.distanceMeters / 1000).toFixed(1) : '?';
        const mins = route.durationMillis ? Math.round(route.durationMillis / 60000) : '?';
        onMetricsRef.current(`Estimated Route: ${km} km (${mins} mins driving)`);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) inFlightRef.current = null;
        lastFetchedKeyRef.current = requestKey;
        checkQuotaError(err);
        onMetricsRef.current(
          err instanceof Error ? err.message : 'Unable to compute route.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originLat, originLng, destLat, destLng]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function PlacesSearchBar({
  onSelectPlace,
}: {
  onSelectPlace: (place: { name: string; pos: LatLngPoint }) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places') as unknown as PlacesLibraryTyped | null;
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const tokenRef = useRef<object | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = query.trim();
    if (!trimmed) {
      lastKeyRef.current = null;
      setSuggestions([]);
      return;
    }
    if (lastKeyRef.current === trimmed) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastKeyRef.current = trimmed;
      if (!tokenRef.current) {
        tokenRef.current = new placesLib.AutocompleteSessionToken();
      }
      placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        locationBias: { center: MAIDUGURI_CENTER, radius: 30000 },
        sessionToken: tokenRef.current,
      })
        .then((res) => {
          if (!cancelled) {
            setError(null);
            setSuggestions(res.suggestions);
          }
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          checkQuotaError(err);
          setSuggestions([]);
          setError(err instanceof Error ? err.message : 'Place search failed.');
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query]);

  const handlePick = useCallback(
    async (s: SuggestionItem) => {
      if (!s.placePrediction) return;
      const place = s.placePrediction.toPlace();
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'viewport'],
        });
        tokenRef.current = null;
        setSuggestions([]);
        setQuery('');
        if (place.location) {
          const pos = { lat: place.location.lat(), lng: place.location.lng() };
          if (map && place.viewport) map.fitBounds(place.viewport as never);
          else if (map) {
            map.setCenter(pos);
            map.setZoom(14);
          }
          onSelectPlace({
            name: place.displayName || place.formattedAddress || 'Selected Place',
            pos,
          });
        }
      } catch (err: unknown) {
        checkQuotaError(err);
        setError(err instanceof Error ? err.message : 'Could not load place details.');
      }
    },
    [map, onSelectPlace]
  );

  return (
    <div style={{ position: 'relative', marginBottom: '0.6rem' }}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search Maiduguri / Borno streets, estates, or landmarks..."
        style={{
          width: '100%',
          padding: '0.5rem 0.75rem',
          border: '1.5px solid #CBD5E1',
          borderRadius: 6,
          fontSize: '0.86rem',
        }}
      />
      {error && <div style={{ color: 'var(--danger-ink)', fontSize: '0.78rem', marginTop: '0.25rem' }}>{error}</div>}
      {suggestions.length > 0 && (
        <ul
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '100%',
            background: 'var(--card)',
            color: 'var(--ink)',
            border: '1.5px solid var(--border)',
            borderRadius: 6,
            zIndex: 20,
            maxHeight: 190,
            overflowY: 'auto',
            listStyle: 'none',
            padding: 0,
            margin: '0.2rem 0 0',
          }}
        >
          {suggestions.map((s, idx) => {
            const pred = s.placePrediction;
            if (!pred) return null;
            return (
              <li
                key={pred.placeId || idx}
                onClick={() => void handlePick(s)}
                style={{
                  padding: '0.45rem 0.7rem',
                  borderBottom: '1px solid var(--divider)',
                  cursor: 'pointer',
                  fontSize: '0.83rem',
                }}
              >
                {pred.text.text}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function InteractiveMapTab({
  listings,
  userCoords,
}: {
  listings: Listing[];
  userCoords: { lat: number; lng: number } | null;
}) {
  const [routeDest, setRouteDest] = useState<{
    name: string;
    pos: LatLngPoint;
  } | null>(null);
  const [routeMetrics, setRouteMetrics] = useState<string | null>(null);
  const origin = userCoords ?? MAIDUGURI_CENTER;

  if (!MAPS_API_KEY) {
    return (
      <div className="status-banner status-banner-danger">
        Google Maps API key (`VITE_GOOGLE_MAPS_API_KEY`) is not available in the environment.
      </div>
    );
  }

  const listingPins = listings
    .filter((l) => typeof l.lat === 'number' && typeof l.lng === 'number')
    .map((l) => ({
      id: l.id,
      title: l.title,
      subtitle: `${l.price} • ${l.location}`,
      pos: { lat: l.lat as number, lng: l.lng as number },
    }));

  return (
    <APIProvider apiKey={MAPS_API_KEY} libraries={['places', 'routes', 'marker']}>
      <div>
        <PlacesSearchBar onSelectPlace={(p) => setRouteDest(p)} />
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.35rem',
            marginBottom: '0.55rem',
            alignItems: 'center',
          }}
        >
          {MAIDUGURI_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              className="tab-btn"
              onClick={() => setRouteDest({ name: hub.name, pos: { lat: hub.lat, lng: hub.lng } })}
            >
              Route to {hub.name.split(',')[0]}
            </button>
          ))}
          {routeDest && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setRouteDest(null);
                setRouteMetrics(null);
              }}
            >
              Clear Route
            </button>
          )}
        </div>

        {routeDest && (
          <div className="status-banner" style={{ marginBottom: '0.6rem', marginTop: 0 }}>
            <strong>Destination:</strong> {routeDest.name}
            {routeMetrics ? ` — ${routeMetrics}` : ' — Calculating driving route...'}
          </div>
        )}

        <div style={{ width: '100%', height: 390, borderRadius: 10, overflow: 'hidden', border: '1.5px solid #CBD5E1' }}>
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={MAIDUGURI_CENTER}
            defaultZoom={12}
            gestureHandling="greedy"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {MAIDUGURI_HUBS.map((hub) => (
              <HubMarker
                key={hub.id}
                title={hub.name}
                position={{ lat: hub.lat, lng: hub.lng }}
                subtitle="Yasheikh Express Service Zone"
                onSelectForRoute={(d) => setRouteDest(d)}
              />
            ))}
            {listingPins.map((lp) => (
              <HubMarker
                key={lp.id}
                title={lp.title}
                position={lp.pos}
                isListing
                subtitle={lp.subtitle}
                onSelectForRoute={(d) => setRouteDest(d)}
              />
            ))}
            {routeDest && (
              <HubMarker
                title={routeDest.name}
                position={routeDest.pos}
                isListing
                subtitle="Selected Destination"
                onSelectForRoute={(d) => setRouteDest(d)}
              />
            )}
            <RouteRenderer
              origin={origin}
              destination={routeDest?.pos ?? null}
              onMetrics={setRouteMetrics}
            />
          </GoogleMap>
        </div>
      </div>
    </APIProvider>
  );
}
