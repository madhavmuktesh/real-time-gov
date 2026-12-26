import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Search,
  MapPin,
  Star,
  Clock,
  Coffee,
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
  List,
  Workflow,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useOfficeLive } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { greeting, statusMeta, timeAgo, STATUS_META } from '../../lib/format';
import AppHeader from '../../components/layout/AppHeader';
import { AuroraBackground, Seal } from '../../components/layout/Brand';
import { Card, Alert, Skeleton, LiveDot, EmptyState } from '../../components/ui/Feedback';
import { FlapStatus, Stamp } from '../../components/ui/Classic';
import { Select } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import OfficeFlowchart from '../../components/citizen/OfficeFlowchart';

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

const dateline = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** An office as an index card from a card catalogue. */
const OfficeListItem = ({ office, active, favorite, onSelect, onToggleFavorite }) => (
  <li>
    <div
      className={`group relative flex items-stretch rounded-md border transition ${
        active ? 'border-forest-600 bg-forest-50 shadow-[inset_3px_0_0_0_#1f482c]' : 'border-ink-900/10 bg-paper-50 hover:border-ink-900/25 hover:bg-white'
      }`}
    >
      <button onClick={() => onSelect(office._id)} className="flex min-w-0 flex-1 flex-col px-3.5 py-3 text-left">
        <span className="line-clamp-2 font-serif text-[17px] font-semibold leading-snug text-ink-900">{office.officeName}</span>
        <span className="mt-1 truncate text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">
          {[office.location?.mandal, office.location?.district].filter(Boolean).join(' · ')}
        </span>
        {office.officerCount !== undefined && (
          <span className="mt-2.5 flex items-center gap-2 border-t border-dashed border-ink-900/10 pt-2">
            <LiveDot status={office.availableCount ? 'Working' : 'Inactive'} size="h-2 w-2" />
            <span className={`font-mono text-xs font-semibold tabular ${office.availableCount ? 'text-forest-700' : 'text-ink-500'}`}>
              {office.availableCount}/{office.officerCount}
            </span>
            <span className="text-[11px] text-ink-500">available</span>
            {office.officeType && <span className="ml-auto truncate text-[10px] font-bold uppercase tracking-[0.12em] text-crop-700">{office.officeType}</span>}
          </span>
        )}
      </button>
      <button
        onClick={() => onToggleFavorite(office._id)}
        className="flex w-11 shrink-0 items-start justify-center border-l border-dashed border-ink-900/10 pt-3 text-ink-400 transition hover:text-brass-600"
        aria-label={favorite ? 'Unpin office' : 'Pin office'}
        aria-pressed={favorite}
      >
        <Star className={`h-4 w-4 ${favorite ? 'fill-brass-300 text-brass-600' : ''}`} />
      </button>
    </div>
  </li>
);

const InfoRow = ({ icon: Icon, children }) => (
  <div className="flex items-start gap-3 border-b border-ink-900/10 py-2.5 text-sm text-ink-700">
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
      {connected && <span className="absolute inline-flex h-full w-full animate-ping2 rounded-full bg-crop-300 opacity-70" />}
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
      <li className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_198px_minmax(0,1.2fr)_5.5rem] items-center gap-4 border-b border-paper-100/10 px-4 py-3 last:border-0">
        <div className="min-w-0">
          <p className="truncate font-semibold text-paper-50">{officer.name}</p>
          <p className="truncate text-xs text-paper-100/55">{officer.designation}</p>
        </div>
        <p className="truncate font-mono text-[11px] uppercase tracking-[0.1em] text-paper-100/60">{officer.department}</p>
        <FlapStatus status={officer.currentStatus} />
        <p className="truncate font-serif text-sm italic text-brass-200">{note ? `“${note}”` : <span className="text-paper-100/25">—</span>}</p>
        <p className="text-right font-mono text-[11px] text-paper-100/55">{since}</p>
      </li>
    );
  }

  return (
    <li className="border-b border-paper-100/10 px-4 py-3.5 last:border-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate">
          <span className="font-semibold text-paper-50">{officer.name}</span>
          <span className="ml-2 text-xs text-paper-100/55">{officer.designation}</span>
        </p>
        <span className="shrink-0 font-mono text-[10.5px] text-paper-100/50">{since}</span>
      </div>
      <FlapStatus status={officer.currentStatus} className="mt-2.5" />
      {note && <p className="mt-2 font-serif text-sm italic leading-snug text-brass-200">“{note}”</p>}
    </li>
  );
};

/** The roster presented as a railway departure board. */
const DepartureBoard = ({ departments, names, wide }) => {
  const now = useClock();
  return (
    <div className="overflow-hidden rounded-xl border-4 border-forest-900 bg-forest-950 text-paper-100 shadow-[0_3px_0_0_#0b1d12]">
      <div className="flex items-center justify-between gap-3 border-b border-paper-100/10 px-4 py-3">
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
  const { user } = useAuth();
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

  const selectOffice = (id) => {
    setSelectedId(id);
    setDeptFilter('All');
    setDetail(null);
    loadDetail(id);
  };

  // Search (debounced). Responses for outdated queries are discarded so a slow
  // earlier request can never overwrite (or freeze) the latest results.
  const autoOpened = useRef(false);
  useEffect(() => {
    let active = true;
    api
      .get('/public/offices', { params: searchParams })
      .then(({ data }) => {
        if (!active) return;
        setResults({ key: searchKey, offices: data, error: null });
        // On wide screens open the first office right away instead of an empty panel
        if (!autoOpened.current && data.length && window.matchMedia('(min-width: 1024px)').matches) {
          autoOpened.current = true;
          selectOffice(data[0]._id);
        }
      })
      .catch((err) => active && setResults({ key: searchKey, offices: [], error: getErrorMessage(err) }));
    return () => {
      active = false;
    };
    // Only re-run when the query changes (selectOffice is recreated every render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, searchKey]);

  const listLoading = results.key !== searchKey;
  const offices = listLoading ? [] : results.offices;
  const listError = listLoading ? null : results.error;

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
            o._id === payload.officerId ? { ...o, currentStatus: payload.status, statusNote: payload.statusNote, statusUpdatedAt: payload.statusUpdatedAt } : o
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
  const openNow = office ? isOpenNow(office.timings) : null;

  // Pinned offices get live counts from the list response when available
  const pinnedWithCounts = pinned.map((p) => offices.find((o) => o._id === p._id) || p);

  return (
    <div className="min-h-screen">
      <AuroraBackground />
      <AppHeader />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Register title page */}
        <header className={`mb-8 animate-fade-up ${selectedId ? 'hidden lg:block' : ''}`}>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-[3px] border-double border-ink-900/25 pb-5">
            <div className="min-w-0">
              <p className="eyebrow">Citizen&apos;s register</p>
              <h1 className="serif-title mt-2 text-4xl sm:text-5xl">
                {greeting()}, <em className="font-normal italic text-forest-700">{user?.name?.split(' ')[0] || 'Citizen'}.</em>
              </h1>
              <p className="mt-2 max-w-xl text-ink-600">Look up any government office and see, as it happens, which officers are at their desks.</p>
            </div>
            <p className="font-serif text-sm italic text-ink-500">{dateline()}</p>
          </div>
        </header>

        <div className={`grid gap-6 ${view === 'map' ? 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : 'lg:grid-cols-[380px_1fr]'}`}>
          {/* ---------- Left: the directory ---------- */}
          <section className={`min-w-0 space-y-4 ${selectedId ? 'hidden lg:block' : ''}`} aria-label="Find an office">
            <div className="overflow-hidden rounded-xl border border-ink-900/10 bg-paper-50 shadow-card">
              <div className="bg-paper-200/60 px-3 pt-3">
                <p className="mb-2 px-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-ink-500">Directory</p>
                <ViewSwitcher view={view} onChange={setView} />
              </div>
              <div className="space-y-3 p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Office, village, mandal or PIN"
                    className="field pl-11"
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
              <Card className="p-4">
                <h2 className="mb-3 flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-brass-700">
                  <Pin className="h-3.5 w-3.5" /> Pinned offices
                </h2>
                <ul className="space-y-2">
                  {pinnedWithCounts.map((o) => (
                    <OfficeListItem key={o._id} office={o} active={o._id === selectedId} favorite onSelect={selectOffice} onToggleFavorite={toggleFavorite} />
                  ))}
                </ul>
              </Card>
            )}

            <Card className="p-4">
              <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-ink-900/10 pb-2.5">
                <h2 className="font-serif text-lg font-semibold text-ink-900">
                  {view === 'flow' ? 'Offices by location' : view === 'map' ? 'Offices on the map' : isSearching ? 'Search results' : 'All offices'}
                </h2>
                {!listLoading && (
                  <span className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500 tabular">
                    {String(offices.length).padStart(2, '0')} {offices.length === 1 ? 'entry' : 'entries'}
                  </span>
                )}
              </div>
              <Alert type="error">{listError}</Alert>
              {listLoading ? (
                <div className="space-y-2">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-24 rounded-md" />
                  ))}
                </div>
              ) : offices.length === 0 ? (
                <EmptyState icon={SearchX} title="No entries found" description="Try another office name, village, mandal or PIN code." className="py-8" />
              ) : view === 'flow' ? (
                <OfficeFlowchart key={searchKey} offices={offices} selectedId={selectedId} onSelect={selectOffice} />
              ) : view === 'map' ? (
                <Suspense fallback={<MapFallback />}>
                  <OfficeMap offices={offices} selectedId={selectedId} onSelect={selectOffice} />
                </Suspense>
              ) : (
                <ul className="space-y-2 lg:max-h-[calc(100vh-420px)] lg:min-h-[240px] lg:overflow-y-auto lg:pr-1">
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
            </Card>
          </section>

          {/* ---------- Right: the register entry ---------- */}
          <section className={`min-w-0 ${selectedId ? '' : 'hidden lg:block'}`} aria-label="Office details">
            {!selectedId ? (
              <Card className="ruled flex min-h-[480px] items-center justify-center">
                <div className="flex flex-col items-center px-6 text-center">
                  <Seal size={88} className="opacity-90" />
                  <h3 className="serif-title mt-5 text-2xl">Choose an office</h3>
                  <p className="mt-2 max-w-sm text-sm text-ink-600">Pick an entry from the directory to open its register: timings, contacts and the live duty board.</p>
                </div>
              </Card>
            ) : (
              <div className="space-y-5">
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
                    {/* Title plate */}
                    <article className="glass animate-fade-up overflow-hidden rounded-xl">
                      <div className="flex items-center justify-between gap-3 border-b border-ink-900/10 bg-paper-200/60 px-5 py-2">
                        <span className="truncate font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-600">
                          Register entry{office.location?.district ? ` · ${office.location.district}` : ''}
                        </span>
                        <LiveLamp connected={connected} />
                      </div>

                      <div className="p-5 sm:p-6">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-bold uppercase tracking-[0.16em]">
                              {office.officeType && <span className="text-crop-700">{office.officeType}</span>}
                              {office.location?.mandal && <span className="text-ink-500">{office.location.mandal}</span>}
                            </div>
                            <h2 className="serif-title mt-2 text-3xl leading-tight sm:text-4xl">{office.officeName}</h2>
                            {office.departmentMinistry && <p className="mt-1 font-serif italic text-ink-600">{office.departmentMinistry}</p>}
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-3">
                            <Button
                              variant="secondary"
                              size="icon"
                              onClick={() => toggleFavorite(office._id)}
                              aria-label={favoriteIds.includes(office._id) ? 'Unpin office' : 'Pin office'}
                            >
                              <Star className={`h-[18px] w-[18px] ${favoriteIds.includes(office._id) ? 'fill-brass-300 text-brass-600' : ''}`} />
                            </Button>
                            {openNow !== null && (
                              <Stamp key={office._id} tone={openNow ? 'forest' : 'vermilion'}>
                                {openNow ? 'Open' : 'Closed'}
                              </Stamp>
                            )}
                          </div>
                        </div>

                        {office.officeDescription && <p className="mt-4 text-sm leading-relaxed text-ink-600">{office.officeDescription}</p>}

                        <div className="mt-4 grid gap-x-6 sm:grid-cols-2">
                          <InfoRow icon={MapPin}>
                            {office.contact?.officeAddress}
                            {office.contact?.postalCode && ` – ${office.contact.postalCode}`}
                          </InfoRow>
                          <InfoRow icon={Clock}>{office.timings?.workingHours}</InfoRow>
                          {office.timings?.lunchBreakTiming && <InfoRow icon={Coffee}>Lunch {office.timings.lunchBreakTiming}</InfoRow>}
                          {office.timings?.weeklyHolidays?.length > 0 && <InfoRow icon={CalendarOff}>Closed on {office.timings.weeklyHolidays.join(', ')}</InfoRow>}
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
                          {office.contact?.officialEmail && (
                            <InfoRow icon={Mail}>
                              <a href={`mailto:${office.contact.officialEmail}`} className="break-all text-forest-700 underline-offset-2 hover:underline">
                                {office.contact.officialEmail}
                              </a>
                            </InfoRow>
                          )}
                        </div>

                        {(office.contact?.websiteUrl || office.location?.googleMapsLocation || office.location?.gpsCoordinates?.lat != null) && (
                          <div className="mt-5 flex flex-wrap gap-2">
                            {office.contact?.websiteUrl && (
                              <Button size="sm" variant="secondary" icon={Globe} href={office.contact.websiteUrl}>
                                Website
                              </Button>
                            )}
                            {(office.location?.googleMapsLocation || office.location?.gpsCoordinates?.lat != null) && (
                              <Button
                                size="sm"
                                variant="secondary"
                                icon={MapIcon}
                                href={
                                  office.location.googleMapsLocation ||
                                  `https://www.google.com/maps/search/?api=1&query=${office.location.gpsCoordinates.lat},${office.location.gpsCoordinates.lng}`
                                }
                              >
                                Directions
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </article>

                    {/* Ledger tallies */}
                    <div className="overflow-hidden rounded-xl border border-ink-900/10 bg-paper-50 shadow-card">
                      <div className="-mb-px -mr-px grid grid-cols-2 sm:grid-cols-4">
                        {Object.entries(STATUS_META).map(([status, meta]) => (
                          <div key={status} className="px-4 py-3.5 shadow-[inset_-1px_-1px_0_rgba(29,29,25,0.1)]">
                            <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">
                              <LiveDot status={status} size="h-2 w-2" />
                              {meta.label}
                            </div>
                            <p className={`mt-1 font-serif text-4xl font-semibold tabular ${statusCounts[status] ? meta.text : 'text-ink-300'}`}>{statusCounts[status]}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Departure board */}
                    {departmentNames.length === 0 ? (
                      <Card>
                        <EmptyState icon={Users} title="No officers on the register" description="This office has not published its staff roster yet." />
                      </Card>
                    ) : (
                      <>
                        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Departments">
                          {['All', ...departmentNames].map((d) => (
                            <button
                              key={d}
                              role="tab"
                              aria-selected={deptFilter === d}
                              onClick={() => setDeptFilter(d)}
                              className={`inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-md border px-3.5 text-[11px] font-bold uppercase tracking-[0.12em] transition ${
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
