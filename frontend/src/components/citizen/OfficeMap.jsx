import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Loader2, X, ArrowRight, Building2, MapPinOff } from 'lucide-react';
import { LiveDot } from '../ui/Feedback';

const INDIA_CENTER = [20.5937, 78.9629];

// OpenStreetMap's public tiles are fine for development and light use. For a
// high-traffic deployment, point VITE_MAP_TILE_URL at your own or a commercial
// tile server (see https://operations.osmfoundation.org/policies/tiles/).
const TILE_URL = import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  import.meta.env.VITE_MAP_TILE_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

const hasGps = (o) => Number.isFinite(o.location?.gpsCoordinates?.lat) && Number.isFinite(o.location?.gpsCoordinates?.lng);

// Pins are built from numbers and fixed class names only — never from office
// text — so no user data is ever injected as HTML.
const pinIcon = (available, active) => {
  // A round seal: forest when officers are in, ink when nobody is available
  const color = available ? 'bg-forest-700' : 'bg-ink-400';
  const ring = active ? 'ring-4 ring-crop-400/70 scale-110' : 'ring-0';
  return L.divIcon({
    className: '',
    html: `<div class="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-paper-50 ${color} ${ring} font-mono text-[13px] font-semibold text-paper-50 shadow-[0_2px_0_rgba(0,0,0,.35)] transition-transform"><span class="absolute inset-[3px] rounded-full border border-dashed border-paper-50/50"></span>${Number(available) || 0}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
};

/** Keeps Leaflet's size in sync with its container (needed after the map was hidden on mobile). */
const SizeWatcher = () => {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
};

/** Frames the pins when the set of locations changes — not on every live count update. */
const FitToOffices = ({ points }) => {
  const map = useMap();
  const lastKey = useRef('');
  useEffect(() => {
    const key = points.map((p) => p.join(',')).join('|');
    if (!points.length || key === lastKey.current) return;
    lastKey.current = key;
    if (points.length === 1) map.setView(points[0], 14);
    else map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
  }, [map, points]);
  return null;
};

const LocateButton = ({ onLocated }) => {
  const map = useMap();
  const [state, setState] = useState('idle');

  const locate = () => {
    if (!navigator.geolocation) return setState('error');
    setState('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = [coords.latitude, coords.longitude];
        onLocated(here);
        map.flyTo(here, 13, { duration: 0.8 });
        setState('idle');
      },
      () => setState('error'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <button
      onClick={locate}
      className="absolute right-3 top-3 z-[500] inline-flex h-10 items-center gap-1.5 rounded-md border border-ink-900/20 bg-paper-50 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-800 shadow-[0_2px_0_0_rgba(29,29,25,.15)] transition hover:bg-white"
      title={state === 'error' ? 'Location unavailable — check browser permissions' : 'Show my location'}
    >
      {state === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className={`h-4 w-4 ${state === 'error' ? 'text-vermilion-600' : 'text-forest-700'}`} />}
      <span className="hidden sm:inline">{state === 'error' ? 'Location blocked' : 'Near me'}</span>
    </button>
  );
};

/**
 * Offices on an interactive map. Desktop: clicking a pin opens the office
 * beside the map. Mobile: a preview card appears first so exploring the map
 * doesn't keep navigating away.
 */
const OfficeMap = ({ offices, selectedId, onSelect, myLocation }) => {
  const [preview, setPreview] = useState(null);
  const [located, setMe] = useState(null);
  // Use the dashboard's known location until the citizen asks the map to re-locate
  const me = located || (myLocation ? [myLocation.lat, myLocation.lng] : null);

  const mapped = useMemo(() => offices.filter(hasGps), [offices]);
  const points = useMemo(() => mapped.map((o) => [o.location.gpsCoordinates.lat, o.location.gpsCoordinates.lng]), [mapped]);
  const unmapped = offices.length - mapped.length;
  const previewOffice = preview && mapped.find((o) => o._id === preview);

  const handlePin = (office) => {
    if (isDesktop()) onSelect(office._id);
    else setPreview(office._id);
  };

  return (
    <div>
      {/* `isolate` keeps Leaflet's high z-index panes beneath the sticky header and modals */}
      <div className="relative isolate h-[58vh] min-h-[340px] overflow-hidden rounded-lg border border-ink-900/15 lg:h-[calc(100vh-360px)] lg:min-h-[440px]">
        <MapContainer
          center={points[0] || INDIA_CENTER}
          zoom={points.length ? 12 : 5}
          scrollWheelZoom={false}
          className="h-full w-full"
          attributionControl
        >
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
          <SizeWatcher />
          <FitToOffices points={points} />
          <LocateButton onLocated={setMe} />
          {me && <CircleMarker center={me} radius={8} pathOptions={{ color: '#fff', weight: 3, fillColor: '#7d9d27', fillOpacity: 1 }} />}
          {mapped.map((o) => (
            <Marker
              key={o._id}
              position={[o.location.gpsCoordinates.lat, o.location.gpsCoordinates.lng]}
              icon={pinIcon(o.availableCount, o._id === selectedId || o._id === preview)}
              title={o.officeName}
              alt={o.officeName}
              keyboard
              eventHandlers={{ click: () => handlePin(o) }}
            />
          ))}
        </MapContainer>

        {/* Legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex gap-3 rounded-md border border-ink-900/15 bg-paper-50/95 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.1em] text-ink-600 shadow-card">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-forest-700" /> Officers in
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-ink-400" /> None now
          </span>
        </div>

        {/* Mobile preview card */}
        {previewOffice && (
          <div className="absolute inset-x-3 bottom-3 z-[600] rounded-lg border border-ink-900/15 bg-paper-50 p-4 shadow-card-hover lg:hidden">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest-700">
                <Building2 className="h-5 w-5 text-paper-50" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-serif text-[17px] font-semibold leading-snug text-ink-900">{previewOffice.officeName}</p>
                <p className="truncate text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">{[previewOffice.location?.mandal, previewOffice.location?.district].filter(Boolean).join(' · ')}</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs">
                  <LiveDot status={previewOffice.availableCount ? 'Working' : 'Inactive'} size="h-2 w-2" />
                  <span className={`font-mono ${previewOffice.availableCount ? 'font-semibold text-forest-700' : 'text-ink-500'}`}>
                    {previewOffice.availableCount || 0} of {previewOffice.officerCount || 0} available
                  </span>
                </p>
              </div>
              <button onClick={() => setPreview(null)} className="-m-1 flex h-10 w-10 items-center justify-center rounded-md text-ink-400 hover:bg-ink-900/5 hover:text-ink-800" aria-label="Close preview">
                <X className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={() => {
                setPreview(null);
                onSelect(previewOffice._id);
              }}
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-forest-700 text-sm font-semibold text-paper-50 shadow-[0_2px_0_0_#0b1d12] transition hover:bg-forest-800"
            >
              View live roster <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {unmapped > 0 && (
        <p className="mt-2 flex items-center gap-1.5 font-serif text-sm italic text-ink-500">
          <MapPinOff className="h-3.5 w-3.5" />
          {unmapped} office{unmapped > 1 ? 's' : ''} without a map location — switch to List or Flowchart to see {unmapped > 1 ? 'them' : 'it'}.
        </p>
      )}
    </div>
  );
};

export default OfficeMap;
