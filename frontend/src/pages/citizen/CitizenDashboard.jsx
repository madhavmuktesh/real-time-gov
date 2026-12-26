import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  MapPin,
  Building2,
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
  Radio,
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
import { AuroraBackground } from '../../components/layout/Brand';
import { Card, Alert, Skeleton, LiveDot, StatusBadge, Badge, Avatar, EmptyState } from '../../components/ui/Feedback';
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

const ViewSwitcher = ({ view, onChange }) => (
  <div role="tablist" aria-label="Office view" className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
    {VIEWS.map(({ id, label, icon: Icon }) => (
      <button
        key={id}
        role="tab"
        aria-selected={view === id}
        onClick={() => onChange(id)}
        className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition ${
          view === id ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {label}
      </button>
    ))}
  </div>
);

const MapFallback = () => <Skeleton className="h-[58vh] min-h-[340px] rounded-2xl lg:h-[calc(100vh-360px)] lg:min-h-[440px]" />;


const OfficeListItem = ({ office, active, favorite, onSelect, onToggleFavorite }) => (
  <li>
    <div
      className={`group relative flex items-start gap-3 rounded-xl border p-3.5 transition ${
        active ? 'border-brand-300 bg-brand-50 shadow-glow' : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100'
      }`}
    >
      <button onClick={() => onSelect(office._id)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
          <Building2 className="h-5 w-5 text-brand-700" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-slate-900">{office.officeName}</span>
          <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
            <MapPin className="h-3 w-3 shrink-0" />
            {[office.location?.mandal, office.location?.district].filter(Boolean).join(', ')}
          </span>
          {office.officerCount !== undefined && (
            <span className="mt-2 flex items-center gap-2 text-xs">
              <LiveDot status={office.availableCount ? 'Working' : 'Inactive'} size="h-2 w-2" />
              <span className={office.availableCount ? 'font-semibold text-emerald-700' : 'text-slate-500'}>
                {office.availableCount} of {office.officerCount} available
              </span>
              {office.officeType && <Badge className="ml-auto">{office.officeType}</Badge>}
            </span>
          )}
        </span>
      </button>
      <button
        onClick={() => onToggleFavorite(office._id)}
        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-amber-800"
        aria-label={favorite ? 'Unpin office' : 'Pin office'}
        aria-pressed={favorite}
      >
        <Star className={`h-4 w-4 ${favorite ? 'fill-amber-300 text-amber-700' : ''}`} />
      </button>
    </div>
  </li>
);

const InfoRow = ({ icon: Icon, children }) => (
  <div className="flex items-start gap-2.5 text-sm text-slate-600">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
    <div className="min-w-0">{children}</div>
  </div>
);

const LivePill = ({ connected }) => (
  <span
    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${
      connected ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-500'
    }`}
  >
    <LiveDot status={connected ? 'Working' : 'Inactive'} size="h-2 w-2" />
    {connected ? 'Live' : 'Reconnecting…'}
  </span>
);

const OfficerCard = ({ officer }) => {
  const meta = statusMeta(officer.currentStatus);
  return (
    <Card hover className="flex animate-fade-in flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <Avatar name={officer.name} status={officer.currentStatus} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{officer.name}</p>
          <p className="truncate text-xs text-slate-500">{officer.designation}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={officer.currentStatus} />
        {officer.statusUpdatedAt && <span className="text-[11px] text-slate-500">updated {timeAgo(officer.statusUpdatedAt)}</span>}
      </div>
      {officer.statusNote && meta.live && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs italic text-slate-600">“{officer.statusNote}”</p>
      )}
    </Card>
  );
};

const DetailSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-48 w-full rounded-2xl" />
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-20 rounded-2xl" />
      ))}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-32 rounded-2xl" />
      ))}
    </div>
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
      <AuroraBackground intensity="subtle" />
      <AppHeader />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className={`mb-8 animate-fade-up ${selectedId ? 'hidden lg:block' : ''}`}>
          <p className="text-sm font-semibold text-brand-700">{greeting()},</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{user?.name?.split(' ')[0] || 'Citizen'} 👋</h1>
          <p className="mt-2 text-slate-500">Find a government office and see who is available right now.</p>
        </div>

        <div className={`grid gap-6 ${view === 'map' ? 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : 'lg:grid-cols-[380px_1fr]'}`}>
          {/* ---------- Left: search & list ---------- */}
          <section className={`min-w-0 space-y-4 ${selectedId ? 'hidden lg:block' : ''}`} aria-label="Find an office">
            <Card className="space-y-3 p-4">
              <ViewSwitcher view={view} onChange={setView} />
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search office, village, mandal, PIN…"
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
            </Card>

            {view === 'list' && !isSearching && pinnedWithCounts.length > 0 && (
              <Card className="p-4">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                  <Pin className="h-4 w-4 text-amber-700" /> Pinned offices
                </h2>
                <ul className="space-y-2">
                  {pinnedWithCounts.map((o) => (
                    <OfficeListItem key={o._id} office={o} active={o._id === selectedId} favorite onSelect={selectOffice} onToggleFavorite={toggleFavorite} />
                  ))}
                </ul>
              </Card>
            )}

            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  {view === 'flow' ? 'Offices by location' : view === 'map' ? 'Offices on map' : isSearching ? 'Results' : 'All offices'}
                </h2>
                {!listLoading && <span className="text-xs text-slate-500">{offices.length} found</span>}
              </div>
              <Alert type="error">{listError}</Alert>
              {listLoading ? (
                <div className="space-y-2">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-20 rounded-xl" />
                  ))}
                </div>
              ) : offices.length === 0 ? (
                <EmptyState icon={SearchX} title="No offices found" description="Try a different name, village or district." className="py-8" />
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

          {/* ---------- Right: office detail ---------- */}
          <section className={`min-w-0 ${selectedId ? '' : 'hidden lg:block'}`} aria-label="Office details">
            {!selectedId ? (
              <Card className="flex min-h-[480px] items-center justify-center">
                <EmptyState
                  icon={Building2}
                  title="Select an office"
                  description="Pick an office from the list to see its live roster, timings and contact details."
                />
              </Card>
            ) : (
              <div className="space-y-5">
                <button
                  onClick={() => setSelectedId(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 lg:hidden"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to offices
                </button>

                <Alert type="error">{detailError}</Alert>

                {detailLoading || !office ? (
                  !detailError && <DetailSkeleton />
                ) : (
                  <>
                    {/* Header */}
                    <Card className="relative animate-fade-up overflow-hidden p-6">
                      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-100 blur-3xl" />
                      <div className="relative flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            {office.officeType && <Badge tone="brand">{office.officeType}</Badge>}
                            {openNow !== null && <Badge tone={openNow ? 'emerald' : 'rose'}>{openNow ? 'Open now' : 'Closed'}</Badge>}
                          </div>
                          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{office.officeName}</h2>
                          <p className="mt-1 text-slate-500">{office.departmentMinistry}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <LivePill connected={connected} />
                          <Button
                            variant="secondary"
                            size="icon"
                            onClick={() => toggleFavorite(office._id)}
                            aria-label={favoriteIds.includes(office._id) ? 'Unpin office' : 'Pin office'}
                          >
                            <Star className={`h-[18px] w-[18px] ${favoriteIds.includes(office._id) ? 'fill-amber-300 text-amber-700' : ''}`} />
                          </Button>
                        </div>
                      </div>

                      {office.officeDescription && <p className="relative mt-4 text-sm leading-relaxed text-slate-600">{office.officeDescription}</p>}

                      <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
                        <InfoRow icon={MapPin}>
                          {office.contact?.officeAddress}
                          {office.contact?.postalCode && ` – ${office.contact.postalCode}`}
                        </InfoRow>
                        <InfoRow icon={Clock}>{office.timings?.workingHours}</InfoRow>
                        {office.timings?.lunchBreakTiming && <InfoRow icon={Coffee}>Lunch: {office.timings.lunchBreakTiming}</InfoRow>}
                        {office.timings?.weeklyHolidays?.length > 0 && <InfoRow icon={CalendarOff}>Closed: {office.timings.weeklyHolidays.join(', ')}</InfoRow>}
                        {office.contact?.phoneNumbers?.length > 0 && (
                          <InfoRow icon={Phone}>
                            {office.contact.phoneNumbers.map((p, i) => (
                              <span key={p}>
                                {i > 0 && ', '}
                                <a href={`tel:${p.replace(/[^\d+]/g, '')}`} className="text-brand-700 hover:underline">
                                  {p}
                                </a>
                              </span>
                            ))}
                          </InfoRow>
                        )}
                        {office.contact?.officialEmail && (
                          <InfoRow icon={Mail}>
                            <a href={`mailto:${office.contact.officialEmail}`} className="break-all text-brand-700 hover:underline">
                              {office.contact.officialEmail}
                            </a>
                          </InfoRow>
                        )}
                      </div>

                      {(office.contact?.websiteUrl || office.location?.googleMapsLocation || office.location?.gpsCoordinates?.lat != null) && (
                        <div className="relative mt-5 flex flex-wrap gap-2">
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
                    </Card>

                    {/* Availability summary */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {Object.entries(STATUS_META).map(([status, meta]) => (
                        <Card key={status} className="p-4">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                            <LiveDot status={status} size="h-2 w-2" />
                            {meta.label}
                          </div>
                          <p className={`mt-1.5 text-2xl font-extrabold tabular-nums ${statusCounts[status] ? meta.text : 'text-slate-400'}`}>{statusCounts[status]}</p>
                        </Card>
                      ))}
                    </div>

                    {/* Roster */}
                    {departmentNames.length === 0 ? (
                      <Card>
                        <EmptyState icon={Users} title="No officers listed yet" description="This office has not published its staff roster." />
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
                              className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                                deptFilter === d ? 'border-brand-300 bg-brand-100 text-slate-900' : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800'
                              }`}
                            >
                              {d}
                              <span className="ml-1.5 text-xs text-slate-500">{d === 'All' ? allOfficers.length : detail.departments[d].length}</span>
                            </button>
                          ))}
                        </div>

                        {visibleDepartments.map((dept) => (
                          <div key={dept}>
                            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-500">
                              <Radio className="h-4 w-4 text-accent-700" /> {dept}
                            </h3>
                            <div className={`grid gap-3 sm:grid-cols-2 ${view === 'map' ? '' : 'xl:grid-cols-3'}`}>
                              {detail.departments[dept].map((o) => (
                                <OfficerCard key={o._id} officer={o} />
                              ))}
                            </div>
                          </div>
                        ))}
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
