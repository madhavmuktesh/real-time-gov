import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Search,
  MapPin,
  Star,
  Clock,
  CalendarOff,
  Phone,
  Mail,
  Globe,
  Map as MapIcon,
  ArrowLeft,
  Users,
  Filter,
  SearchX,
  Pin,
  LocateFixed,
  Navigation,
  X,
  List,
  Workflow,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useOfficeLive } from '../../services/socket';
import { statusMeta, timeAgo, STATUS_META } from '../../lib/format';
import AppHeader from '../../components/layout/AppHeader';
import { AuroraBackground, Seal } from '../../components/layout/Brand';
import { Card, Alert, Skeleton, LiveDot, EmptyState } from '../../components/ui/Feedback';
import { FlapStatus } from '../../components/ui/Classic';
import { ReportAbsence, ReportWarning } from '../../components/citizen/AbsenceReport';
import { Select } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import OfficeFlowchart from '../../components/citizen/OfficeFlowchart';
import { useNearMe, distanceKm, formatKm } from '../../lib/useNearMe';

// Leaflet is only downloaded when a citizen actually opens the map view
const OfficeMap = lazy(() => import('../../components/citizen/OfficeMap'));

/* ---------- helpers ---------- */

/** Parse "09:00 AM - 05:00 PM" into minutes-of-day; returns null if unparseable. */
const parseHours = (text = '') => {
  const parts = text.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/gi);
  if (!parts || parts.length < 2) return null;
  const toMin = (s) => {
    const m = s.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
    let h = Number(m[1]);
    const meridiem = m[3]?.toUpperCase();
    if (meridiem === 'PM' && h < 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    return h * 60 + Number(m[2] || 0);
  };
  const open = toMin(parts[0]);
  const close = toMin(parts[1]);
  return close > open ? { open, close } : null;
};

const isOpenNow = (timings) => {
  const hours = parseHours(timings?.workingHours);
  if (!hours) return null;
  const now = new Date();
  const day = now.toLocaleDateString('en-US', { weekday: 'long' });
  const holidays = (timings?.weeklyHolidays || []).map((d) => d.toLowerCase());
  if (holidays.includes(day.toLowerCase())) return false;
  // "Second Saturday" style holidays
  const nth = Math.ceil(now.getDate() / 7);
  const ordinal = ['first', 'second', 'third', 'fourth', 'fifth'][nth - 1];
  if (holidays.includes(`${ordinal} ${day.toLowerCase()}`)) return false;
  const mins = now.getHours() * 60 + now.getMinutes();
  return mins >= hours.open && mins < hours.close;
};

const useDebounced = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

/** Subscribe to a CSS media query (used to switch the duty board to its wide table layout). */
const useMediaQuery = (query) =>
  useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', cb);
      return () => mql.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false
  );

const VIEW_KEY = 'gc_citizen_view';
const VIEWS = [
  { id: 'list', label: 'List', icon: List },
  { id: 'flow', label: 'Flowchart', icon: Workflow },
  { id: 'map', label: 'Map', icon: MapIcon },
];

const readView = () => {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return VIEWS.some((x) => x.id === v) ? v : 'list';
  } catch {
    return 'list';
  }
};

/* ---------- sub components ---------- */

/** Classic index tabs: the active tab joins the card below it. */
const ViewSwitcher = ({ view, onChange }) => (
  <div role="tablist" aria-label="Office view" className="flex border-b border-ink-900/15">
    {VIEWS.map(({ id, label, icon: Icon }) => (
      <button
        key={id}
        role="tab"
        aria-selected={view === id}
        onClick={() => onChange(id)}
        className={`relative -mb-px flex h-11 flex-1 items-center justify-center gap-1.5 rounded-t-md border text-[11px] font-bold uppercase tracking-[0.14em] transition ${
          view === id ? 'border-ink-900/15 border-b-paper-50 bg-paper-50 text-forest-800' : 'border-transparent text-ink-500 hover:text-ink-900'
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </button>
    ))}
  </div>
);

const MapFallback = () => <Skeleton className="h-[58vh] min-h-[340px] rounded-xl lg:h-[calc(100vh-360px)] lg:min-h-[440px]" />;

const useClock = (interval = 30000) => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
};


/** An office as a compact index card: name, distance, live availability, place. */
const OfficeListItem = ({ office, active, favorite, onSelect, onToggleFavorite }) => (
  <li>
    <div
      className={`group relative flex items-stretch rounded-md border transition ${
        active ? 'border-forest-600 bg-forest-50 shadow-[inset_3px_0_0_0_#1f482c]' : 'border-ink-900/10 bg-paper-50 hover:border-ink-900/25 hover:bg-white'
      }`}
    >
      <button onClick={() => onSelect(office._id)} className="flex min-w-0 flex-1 flex-col px-3 py-2.5 text-left">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate font-serif text-[16px] font-semibold leading-snug text-ink-900">{office.officeName}</span>
          {office._km != null && <span className="shrink-0 font-mono text-[11px] font-semibold text-ink-600 tabular">{formatKm(office._km)}</span>}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-[12px]">
          {office.officerCount !== undefined && (
            <>
              <LiveDot status={office.availableCount ? 'Working' : 'Inactive'} size="h-2 w-2" />
              <span className={`font-mono font-semibold tabular ${office.availableCount ? 'text-forest-700' : 'text-ink-500'}`}>
                {office.availableCount}/{office.officerCount}
              </span>
              <span className="text-ink-500">in</span>
              <span className="text-ink-300">·</span>
            </>
          )}
          <span className="min-w-0 truncate text-ink-500">{[office.location?.mandal, office.location?.district].filter(Boolean).join(', ')}</span>
        </span>
      </button>
      <button
        onClick={() => onToggleFavorite(office._id)}
        className="flex w-10 shrink-0 items-center justify-center border-l border-dashed border-ink-900/10 text-ink-400 transition hover:text-brass-600"
        aria-label={favorite ? 'Unpin office' : 'Pin office'}
        aria-pressed={favorite}
      >
        <Star className={`h-4 w-4 ${favorite ? 'fill-brass-300 text-brass-600' : ''}`} />
      </button>
    </div>
  </li>
);

/** Adds `_km` to each office and orders nearest first (offices without GPS go last). */
const sortByDistance = (list, coords) =>
  list
    .map((o) => {
      const g = o.location?.gpsCoordinates;
      return { ...o, _km: Number.isFinite(g?.lat) && Number.isFinite(g?.lng) ? distanceKm(coords, g) : null };
    })
    .sort((a, b) => (a._km ?? Infinity) - (b._km ?? Infinity));

const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

/**
 * The first thing a citizen sees: the nearest office with officers in right
 * now, or a one-tap prompt to share their location.
 */
const QuickAnswer = ({ near, offices, onOpen }) => {
  if (near.status === 'ready') {
    const best = offices.find((o) => o._km != null && o.availableCount > 0) || offices.find((o) => o._km != null);
    return (
      <div className="flex flex-col gap-1.5 rounded-lg border border-forest-800 bg-forest-800 px-3 py-2.5 text-paper-50 sm:flex-row sm:items-center sm:gap-4 sm:px-4">
        <span className="inline-flex shrink-0 items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-crop-200">
          <Navigation className="h-3.5 w-3.5" /> Nearest {best?.availableCount ? 'with officers in' : 'office'}
        </span>
        {best ? (
          <button onClick={() => onOpen(best._id)} className="group flex min-w-0 flex-1 items-center gap-3 text-left">
            <span className="min-w-0 truncate font-serif text-lg font-semibold underline-offset-4 group-hover:underline">{best.officeName}</span>
            <span className="shrink-0 font-mono text-xs text-paper-100/75 tabular">{formatKm(best._km)}</span>
            <span className={`shrink-0 font-mono text-xs font-semibold tabular ${best.availableCount ? 'text-crop-200' : 'text-paper-100/60'}`}>
              {best.availableCount}/{best.officerCount} in
            </span>
            <span className="ml-auto hidden shrink-0 text-xs font-semibold text-paper-100/80 sm:inline">Open →</span>
          </button>
        ) : (
          <span className="flex-1 text-sm text-paper-100/80">No office in the register has a map location yet.</span>
        )}
        <button
          onClick={near.clear}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-paper-100/60 hover:bg-white/10 hover:text-paper-50 sm:flex"
          aria-label="Stop using my location"
          title="Stop using my location"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-ink-900/15 bg-paper-50 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4 sm:px-4">
      <p className="min-w-0 flex-1 text-sm text-ink-700">
        {near.status === 'denied'
          ? 'Location access is blocked in your browser. Allow it to see the nearest offices first, or search below.'
          : near.status === 'unavailable'
            ? 'Your location could not be found right now. Try again, or search below.'
            : 'See the offices closest to you first, with who is in right now.'}
      </p>
      {near.status !== 'denied' && (
        <Button size="sm" icon={LocateFixed} onClick={near.locate} loading={near.status === 'locating'} className="shrink-0">
          {near.status === 'locating' ? 'Finding you…' : 'Offices near me'}
        </Button>
      )}
    </div>
  );
};

const InfoRow = ({ icon: Icon, children }) => (
  <div className="flex items-start gap-2.5 border-b border-ink-900/10 py-2 text-sm text-ink-700">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
    <div className="min-w-0">{children}</div>
  </div>
);

/** Signal lamp showing whether the live feed is connected. */
const LiveLamp = ({ connected }) => (
  <span
    className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] ${
      connected ? 'border-forest-700 bg-forest-800 text-crop-200' : 'border-ink-900/15 bg-paper-200 text-ink-500'
    }`}
  >
    <span className="relative flex h-2 w-2">
      {connected && <span className="absolute inline-flex h-full w-full rounded-full bg-crop-300 opacity-70" />}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${connected ? 'bg-crop-300' : 'bg-ink-400'}`} />
    </span>
    {connected ? 'Live' : 'Reconnecting'}
  </span>
);

/** One officer on the departure board. `wide` lays it out as a 5-column table row. */
const BoardRow = ({ officer, wide }) => {
  const meta = statusMeta(officer.currentStatus);
  const note = officer.statusNote && meta.live ? officer.statusNote : '';
  const since = officer.statusUpdatedAt ? timeAgo(officer.statusUpdatedAt) : '—';

  if (wide) {
    return (
      <li className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_198px_minmax(0,1.2fr)_5.5rem] items-center gap-4 border-b border-paper-100/10 px-4 py-2.5 last:border-0">
        <div className="min-w-0">
          <p className="truncate font-semibold text-paper-50">{officer.name}</p>
          <p className="truncate text-xs text-paper-100/55">{officer.designation}</p>
        </div>
        <p className="truncate font-mono text-[11px] uppercase tracking-[0.1em] text-paper-100/60">{officer.department}</p>
        <FlapStatus status={officer.currentStatus} />
        <p className="truncate font-serif text-sm italic text-brass-200">{note ? `“${note}”` : <span className="text-paper-100/25">—</span>}</p>
        <p className="text-right font-mono text-[11px] text-paper-100/55">{since}</p>
        {officer.currentStatus === 'Working' && (
          <div className="col-span-full -mt-1">
            <ReportWarning reports={officer.absenceReports} tone="dark" />
            <ReportAbsence officer={officer} tone="dark" />
          </div>
        )}
      </li>
    );
  }

  return (
    <li className="border-b border-paper-100/10 px-3 py-2.5 last:border-0 sm:px-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate">
          <span className="font-semibold text-paper-50">{officer.name}</span>
          <span className="ml-2 text-xs text-paper-100/55">{officer.designation}</span>
        </p>
        <span className="shrink-0 font-mono text-[10.5px] text-paper-100/50">{since}</span>
      </div>
      <FlapStatus status={officer.currentStatus} className="mt-1.5" />
      {note && <p className="mt-2 font-serif text-sm italic leading-snug text-brass-200">“{note}”</p>}
      {officer.currentStatus === 'Working' && <ReportWarning reports={officer.absenceReports} tone="dark" />}
      <ReportAbsence officer={officer} tone="dark" />
    </li>
  );
};

/** The roster presented as a railway departure board. */
const DepartureBoard = ({ departments, names, wide }) => {
  const now = useClock();
  return (
    <div className="overflow-hidden rounded-lg border-2 border-forest-900 bg-forest-950 text-paper-100">
      <div className="flex items-center justify-between gap-3 border-b border-paper-100/10 px-4 py-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-brass-300">Duty board</span>
        <span className="font-mono text-xs font-semibold text-crop-200 tabular">{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      {wide && (
        <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_198px_minmax(0,1.2fr)_5.5rem] gap-4 border-b border-paper-100/15 px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-paper-100/45">
          <span>Officer</span>
          <span>Desk</span>
          <span>Status</span>
          <span>Note</span>
          <span className="text-right">Since</span>
        </div>
      )}
      {names.map((dept) => (
        <section key={dept} aria-label={dept}>
          <h3 className="flex items-center justify-between bg-forest-900/70 px-4 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.22em] text-brass-300">
            <span className="truncate">{dept}</span>
            <span className="shrink-0 text-paper-100/40 tabular">{String(departments[dept].length).padStart(2, '0')}</span>
          </h3>
          <ul>
            {departments[dept].map((o) => (
              <BoardRow key={o._id} officer={o} wide={wide} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

const DetailSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-56 w-full rounded-xl" />
    <Skeleton className="h-24 w-full rounded-xl" />
    <Skeleton className="h-72 w-full rounded-xl" />
  </div>
);

/* ---------- page ---------- */

const CitizenDashboard = () => {
  const toast = useToast();

  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('');
  const [type, setType] = useState('');
  const [locations, setLocations] = useState({ districts: [], types: [] });
  const debouncedQuery = useDebounced(query.trim());

  const [results, setResults] = useState({ key: null, offices: [], error: null });

  const [favoriteIds, setFavoriteIds] = useState([]);
  const [pinned, setPinned] = useState([]);

  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [deptFilter, setDeptFilter] = useState('All');
  const [view, setViewState] = useState(readView);
  const isXl = useMediaQuery('(min-width: 1280px)');

  const setView = (next) => {
    setViewState(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* storage unavailable — the choice just won't be remembered */
    }
  };

  const isSearching = Boolean(debouncedQuery || district || type);

  // Filters + favourites on mount
  useEffect(() => {
    api
      .get('/public/locations')
      .then(({ data }) => setLocations(data))
      .catch(() => {});
    api
      .get('/auth/me')
      .then(({ data }) => setFavoriteIds(data.favoriteOffices || []))
      .catch(() => {});
    api
      .get('/auth/favorites')
      .then(({ data }) => setPinned(data.offices || []))
      .catch(() => {});
  }, []);

  const searchParams = useMemo(() => {
    const params = {};
    if (debouncedQuery) params.q = debouncedQuery;
    if (district) params.district = district;
    if (type) params.type = type;
    return params;
  }, [debouncedQuery, district, type]);
  const searchKey = JSON.stringify(searchParams);

  const fetchOffices = useCallback(
    () =>
      api
        .get('/public/offices', { params: searchParams })
        .then(({ data }) => setResults({ key: searchKey, offices: data, error: null }))
        .catch((err) => setResults({ key: searchKey, offices: [], error: getErrorMessage(err) })),
    [searchParams, searchKey]
  );

  const loadDetail = useCallback(async (id, { silent = false } = {}) => {
    if (!silent) {
      setDetailLoading(true);
      setDetailError(null);
    }
    try {
      const { data } = await api.get(`/public/offices/${id}`);
      setDetail(data);
    } catch (err) {
      if (!silent) setDetailError(getErrorMessage(err));
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, []);

  // Auto-opening (desktop only) stops as soon as the citizen picks an office themselves
  const userPicked = useRef(false);
  const selectedRef = useRef(null);
  const resultsRef = useRef([]);
  const nearRef = useRef({ status: 'idle', coords: null });

  const openOffice = (id, { auto = false } = {}) => {
    if (!auto) userPicked.current = true;
    setSelectedId(id);
    setDeptFilter('All');
    setDetail(null);
    loadDetail(id);
  };
  const selectOffice = (id) => openOffice(id);

  const tryAutoOpen = (list, coords) => {
    if (userPicked.current || !list.length || !isDesktop()) return;
    const best = coords ? sortByDistance(list, coords)[0] : list[0];
    if (best && best._id !== selectedRef.current) openOffice(best._id, { auto: true });
  };

  const near = useNearMe({ onLocated: (here) => tryAutoOpen(resultsRef.current, here) });

  // Search (debounced). Responses for outdated queries are discarded so a slow
  // earlier request can never overwrite (or freeze) the latest results.
  useEffect(() => {
    let active = true;
    api
      .get('/public/offices', { params: searchParams })
      .then(({ data }) => {
        if (!active) return;
        setResults({ key: searchKey, offices: data, error: null });
        // On wide screens open the best match right away — never an empty panel.
        // When the location arrives later, the nearest office replaces it
        // (unless the citizen has already picked one).
        tryAutoOpen(data, nearRef.current.coords);
      })
      .catch((err) => active && setResults({ key: searchKey, offices: [], error: getErrorMessage(err) }));
    return () => {
      active = false;
    };
    // Only re-run when the query changes (tryAutoOpen is recreated every render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, searchKey]);

  const listLoading = results.key !== searchKey;
  const rawOffices = useMemo(() => (listLoading ? [] : results.offices), [listLoading, results.offices]);
  const listError = listLoading ? null : results.error;
  // Nearest first once we know where the citizen is
  const offices = useMemo(() => (near.coords ? sortByDistance(rawOffices, near.coords) : rawOffices), [rawOffices, near.coords]);

  useEffect(() => {
    resultsRef.current = rawOffices;
    selectedRef.current = selectedId;
    nearRef.current = { status: near.status, coords: near.coords };
  });

  // Live status updates for the office being viewed
  const connected = useOfficeLive(selectedId, (payload) => {
    const existing = detail && Object.values(detail.departments).flat().find((o) => o._id === payload.officerId);
    if (!existing) {
      // New or removed officer — resync quietly
      loadDetail(payload.officeId, { silent: true });
      fetchOffices();
      return;
    }

    setDetail((prev) => ({
      ...prev,
      departments: Object.fromEntries(
        Object.entries(prev.departments).map(([dept, list]) => [
          dept,
          list.map((o) =>
            // A status change is the officer's answer to any open report
            o._id === payload.officerId
              ? { ...o, currentStatus: payload.status, statusNote: payload.statusNote, statusUpdatedAt: payload.statusUpdatedAt, absenceReports: null }
              : o
          ),
        ])
      ),
    }));

    // Keep the list's "X of Y available" counter in sync without refetching
    const delta = (payload.status === 'Working') - (existing.currentStatus === 'Working');
    if (delta) {
      setResults((r) => ({
        ...r,
        offices: r.offices.map((o) => (o._id === payload.officeId ? { ...o, availableCount: Math.max(0, o.availableCount + delta) } : o)),
      }));
    }
  }, (payload) => {
    const absenceReports = payload.count ? { count: payload.count, lastAt: payload.lastAt } : null;
    setDetail((prev) =>
      prev && {
        ...prev,
        departments: Object.fromEntries(
          Object.entries(prev.departments).map(([dept, list]) => [dept, list.map((o) => (o._id === payload.officerId ? { ...o, absenceReports } : o))])
        ),
      }
    );
  });

  const toggleFavorite = async (officeId) => {
    try {
      const { data } = await api.put(`/auth/favorites/${officeId}`);
      setFavoriteIds(data.favoriteOffices);
      const { data: fav } = await api.get('/auth/favorites');
      setPinned(fav.offices || []);
      toast.success(data.favorite ? 'Office pinned' : 'Office unpinned');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const allOfficers = useMemo(() => Object.values(detail?.departments || {}).flat(), [detail]);
  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(Object.keys(STATUS_META).map((k) => [k, 0]));
    allOfficers.forEach((o) => {
      counts[o.currentStatus in counts ? o.currentStatus : 'Inactive'] += 1;
    });
    return counts;
  }, [allOfficers]);

  const departmentNames = Object.keys(detail?.departments || {});
  const visibleDepartments = deptFilter === 'All' ? departmentNames : departmentNames.filter((d) => d === deptFilter);

  const office = detail?.officeData;
  const selectedKm = offices.find((o) => o._id === selectedId)?._km ?? null;
  const openNow = office ? isOpenNow(office.timings) : null;

  // Pinned offices get live counts from the list response when available
  const pinnedWithCounts = pinned.map((p) => offices.find((o) => o._id === p._id) || p);

  return (
    <div className="min-h-screen">
      <AuroraBackground />
      <AppHeader wide />

      <main className="mx-auto max-w-[1600px] px-3 py-3 sm:px-4 lg:px-6 lg:py-4">
        {/* Straight to the answer: nearest office with officers in, or a one-tap location prompt */}
        <div className={`mb-3 ${selectedId ? 'hidden lg:block' : ''}`}>
          <QuickAnswer near={near} offices={offices} onOpen={selectOffice} />
        </div>

        <div className={`grid gap-3 lg:gap-4 ${view === 'map' ? 'lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' : 'lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]'}`}>
          {/* ---------- Left: the directory ---------- */}
          <section className={`min-w-0 space-y-3 lg:sticky lg:top-[88px] lg:self-start ${selectedId ? 'hidden lg:block' : ''}`} aria-label="Find an office">
            <div className="overflow-hidden rounded-lg border border-ink-900/10 bg-paper-50 shadow-card">
              <div className="bg-paper-200/60 px-2 pt-1.5">
                <ViewSwitcher view={view} onChange={setView} />
              </div>
              <div className="space-y-2 p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Office, village, mandal or PIN"
                    className="field h-11 py-2 pl-10"
                    aria-label="Search offices"
                    maxLength={100}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={district} onChange={(e) => setDistrict(e.target.value)} icon={MapPin} aria-label="Filter by district">
                    <option value="">All districts</option>
                    {locations.districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                  <Select value={type} onChange={(e) => setType(e.target.value)} icon={Filter} aria-label="Filter by office type">
                    <option value="">All types</option>
                    {locations.types.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </div>

            {view === 'list' && !isSearching && pinnedWithCounts.length > 0 && (
              <div className="rounded-lg border border-ink-900/10 bg-paper-50 p-2.5 shadow-card">
                <h2 className="mb-2 flex items-center gap-2 px-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-brass-700">
                  <Pin className="h-3.5 w-3.5" /> Pinned
                </h2>
                <ul className="space-y-1.5">
                  {pinnedWithCounts.map((o) => (
                    <OfficeListItem key={o._id} office={o} active={o._id === selectedId} favorite onSelect={selectOffice} onToggleFavorite={toggleFavorite} />
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-lg border border-ink-900/10 bg-paper-50 p-2.5 shadow-card">
              <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
                <h2 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-ink-600">
                  {view === 'flow' ? 'By location' : view === 'map' ? 'On the map' : near.coords ? 'Nearest first' : isSearching ? 'Results' : 'All offices'}
                </h2>
                {!listLoading && <span className="shrink-0 font-mono text-[11px] text-ink-500 tabular">{offices.length} found</span>}
              </div>
              <Alert type="error">{listError}</Alert>
              {listLoading ? (
                <div className="space-y-1.5">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-[58px] rounded-md" />
                  ))}
                </div>
              ) : offices.length === 0 ? (
                <EmptyState icon={SearchX} title="No offices found" description="Try another office name, village, mandal or PIN code." className="py-6" />
              ) : view === 'flow' ? (
                <OfficeFlowchart key={searchKey} offices={offices} selectedId={selectedId} onSelect={selectOffice} />
              ) : view === 'map' ? (
                <Suspense fallback={<MapFallback />}>
                  <OfficeMap offices={offices} selectedId={selectedId} onSelect={selectOffice} myLocation={near.coords} />
                </Suspense>
              ) : (
                <ul className="space-y-1.5 lg:max-h-[calc(100vh-330px)] lg:min-h-[200px] lg:overflow-y-auto lg:pr-1">
                  {offices.map((o) => (
                    <OfficeListItem
                      key={o._id}
                      office={o}
                      active={o._id === selectedId}
                      favorite={favoriteIds.includes(o._id)}
                      onSelect={selectOffice}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* ---------- Right: the register entry ---------- */}
          <section className={`min-w-0 ${selectedId ? '' : 'hidden lg:block'}`} aria-label="Office details">
            {!selectedId ? (
              <Card className="ruled flex min-h-[360px] items-center justify-center">
                <div className="flex flex-col items-center px-6 text-center">
                  <Seal size={88} className="opacity-90" />
                  <h3 className="serif-title mt-5 text-2xl">Choose an office</h3>
                  <p className="mt-2 max-w-sm text-sm text-ink-600">Pick an office from the list to see who is in, its timings and contacts.</p>
                </div>
              </Card>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={() => setSelectedId(null)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-ink-600 transition hover:bg-ink-900/5 hover:text-ink-900 lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to directory
                </button>

                <Alert type="error">{detailError}</Alert>

                {detailLoading || !office ? (
                  !detailError && <DetailSkeleton />
                ) : (
                  <>
                    {/* Office header: name, open/closed, live feed, distance, counts — all in one compact card */}
                    <article className="glass overflow-hidden rounded-lg">
                      <div className="p-3 sm:p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10.5px] font-bold uppercase tracking-[0.14em]">
                              {openNow !== null && (
                                <span className={`rounded border px-1.5 py-0.5 ${openNow ? 'border-forest-300 bg-forest-50 text-forest-800' : 'border-vermilion-300 bg-vermilion-50 text-vermilion-700'}`}>
                                  {openNow ? 'Open now' : 'Closed'}
                                </span>
                              )}
                              {office.officeType && <span className="text-crop-700">{office.officeType}</span>}
                              {[office.location?.mandal, office.location?.district].filter(Boolean).length > 0 && (
                                <span className="text-ink-500">{[office.location?.mandal, office.location?.district].filter(Boolean).join(' · ')}</span>
                              )}
                              {selectedKm != null && <span className="font-mono normal-case tracking-normal text-ink-600">{formatKm(selectedKm)} away</span>}
                            </div>
                            <h2 className="serif-title mt-1 text-2xl leading-tight sm:text-[28px]">{office.officeName}</h2>
                            {office.departmentMinistry && <p className="text-sm italic text-ink-600">{office.departmentMinistry}</p>}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <LiveLamp connected={connected} />
                            <Button
                              variant="secondary"
                              size="icon"
                              onClick={() => toggleFavorite(office._id)}
                              aria-label={favoriteIds.includes(office._id) ? 'Unpin office' : 'Pin office'}
                            >
                              <Star className={`h-[18px] w-[18px] ${favoriteIds.includes(office._id) ? 'fill-brass-300 text-brass-600' : ''}`} />
                            </Button>
                          </div>
                        </div>

                        <div className="mt-3 grid gap-x-5 sm:grid-cols-2 xl:grid-cols-3">
                          <InfoRow icon={Clock}>
                            {office.timings?.workingHours}
                            {office.timings?.lunchBreakTiming && <span className="text-ink-500"> · lunch {office.timings.lunchBreakTiming}</span>}
                          </InfoRow>
                          {office.timings?.weeklyHolidays?.length > 0 && <InfoRow icon={CalendarOff}>Closed {office.timings.weeklyHolidays.join(', ')}</InfoRow>}
                          {office.contact?.phoneNumbers?.length > 0 && (
                            <InfoRow icon={Phone}>
                              {office.contact.phoneNumbers.map((p, i) => (
                                <span key={p}>
                                  {i > 0 && ', '}
                                  <a href={`tel:${p.replace(/[^\d+]/g, '')}`} className="font-mono text-forest-700 underline-offset-2 hover:underline">
                                    {p}
                                  </a>
                                </span>
                              ))}
                            </InfoRow>
                          )}
                          <InfoRow icon={MapPin}>
                            {office.contact?.officeAddress}
                            {office.contact?.postalCode && ` – ${office.contact.postalCode}`}
                          </InfoRow>
                          {office.contact?.officialEmail && (
                            <InfoRow icon={Mail}>
                              <a href={`mailto:${office.contact.officialEmail}`} className="break-all text-forest-700 underline-offset-2 hover:underline">
                                {office.contact.officialEmail}
                              </a>
                            </InfoRow>
                          )}
                          {(office.contact?.websiteUrl || office.location?.googleMapsLocation || office.location?.gpsCoordinates?.lat != null) && (
                            <div className="flex flex-wrap items-center gap-2 border-b border-ink-900/10 py-2">
                              {(office.location?.googleMapsLocation || office.location?.gpsCoordinates?.lat != null) && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  icon={MapIcon}
                                  href={
                                    office.location.googleMapsLocation ||
                                    `https://www.google.com/maps/dir/?api=1&destination=${office.location.gpsCoordinates.lat},${office.location.gpsCoordinates.lng}`
                                  }
                                >
                                  Directions
                                </Button>
                              )}
                              {office.contact?.websiteUrl && (
                                <Button size="sm" variant="ghost" icon={Globe} href={office.contact.websiteUrl}>
                                  Website
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status counts, built into the header */}
                      <div className="grid grid-cols-4 border-t border-ink-900/10 bg-paper-200/40">
                        {Object.entries(STATUS_META).map(([status, meta]) => (
                          <div key={status} className="border-r border-ink-900/10 px-2 py-2 last:border-r-0 sm:px-4">
                            <p className={`font-serif text-2xl font-semibold leading-none tabular ${statusCounts[status] ? meta.text : 'text-ink-300'}`}>{statusCounts[status]}</p>
                            <p className="mt-1 flex items-center gap-1.5 text-[9.5px] font-bold uppercase leading-tight tracking-[0.02em] text-ink-500 sm:text-[10px] sm:tracking-[0.1em]">
                              <span className="hidden sm:inline-flex">
                                <LiveDot status={status} size="h-1.5 w-1.5" />
                              </span>
                              {meta.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </article>

                    {/* Departure board */}
                    {departmentNames.length === 0 ? (
                      <Card>
                        <EmptyState icon={Users} title="No officers on the register" description="This office has not published its staff roster yet." />
                      </Card>
                    ) : (
                      <>
                        <div className="scrollbar-none -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Departments">
                          {['All', ...departmentNames].map((d) => (
                            <button
                              key={d}
                              role="tab"
                              aria-selected={deptFilter === d}
                              onClick={() => setDeptFilter(d)}
                              className={`inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-md border px-3 text-[11px] font-bold uppercase tracking-[0.12em] transition ${
                                deptFilter === d
                                  ? 'border-forest-800 bg-forest-800 text-paper-50'
                                  : 'border-ink-900/15 bg-paper-50 text-ink-600 hover:border-ink-900/30 hover:text-ink-900'
                              }`}
                            >
                              {d}
                              <span className={`ml-2 font-mono tabular ${deptFilter === d ? 'text-crop-200' : 'text-ink-400'}`}>
                                {d === 'All' ? allOfficers.length : detail.departments[d].length}
                              </span>
                            </button>
                          ))}
                        </div>

                        <DepartureBoard departments={detail.departments} names={visibleDepartments} wide={isXl && view !== 'map'} />
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default CitizenDashboard;
