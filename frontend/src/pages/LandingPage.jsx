import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Clock, LocateFixed, MapPin, Search, X } from 'lucide-react';
import api from '../services/api';
import { useOfficeLive } from '../services/socket';
import { useAuth, homeFor } from '../context/AuthContext';
import { Logo, TricolourBar } from '../components/layout/Brand';
import { StatusBadge } from '../components/ui/Feedback';
import Button from '../components/ui/Button';
import { distanceKm, formatKm, useNearMe } from '../lib/useNearMe';
import { ReportAbsence, ReportWarning } from '../components/citizen/AbsenceReport';

const STEPS = [
  { title: 'Search', text: 'Type the office, village, mandal or PIN code.' },
  { title: 'Check', text: 'See which officers are at their desk right now.' },
  { title: 'Visit', text: 'Go when the officer you need is in.' },
];

// Officers who can help you now are listed first
const STATUS_ORDER = { Working: 0, 'On Break': 1, 'Field Duty': 2, Inactive: 3 };

const placeOf = (o) => [o.location?.village, o.location?.mandal, o.location?.district].filter(Boolean).join(', ');

const useDebounced = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

/* ---------- one office's live roster, shown when a row is opened ---------- */

const OfficeRoster = ({ officeId, onAvailableChange }) => {
  const [state, setState] = useState({ loading: true, officers: [], office: null, failed: false });

  useEffect(() => {
    let active = true;
    api
      .get(`/public/offices/${officeId}`)
      .then(({ data }) => {
        if (!active) return;
        setState({ loading: false, office: data.officeData, officers: Object.values(data.departments || {}).flat(), failed: false });
      })
      .catch(() => active && setState({ loading: false, officers: [], office: null, failed: true }));
    return () => {
      active = false;
    };
  }, [officeId]);

  const updateOfficer = (id, changes) => setState((prev) => ({ ...prev, officers: prev.officers.map((o) => (o._id === id ? { ...o, ...changes } : o)) }));
  const connected = useOfficeLive(
    state.failed ? null : officeId,
    // A status change is the officer's answer to any open report
    (p) => updateOfficer(p.officerId, { currentStatus: p.status, statusNote: p.statusNote, absenceReports: null }),
    (p) => updateOfficer(p.officerId, { absenceReports: p.count ? { count: p.count, lastAt: p.lastAt } : null })
  );

  // Keep the row's "x of y in" in step with the live roster
  const availableNow = state.officers.filter((o) => o.currentStatus === 'Working').length;
  const notifyRef = useRef(onAvailableChange);
  useEffect(() => {
    notifyRef.current = onAvailableChange;
  });
  useEffect(() => {
    if (!state.loading && !state.failed) notifyRef.current?.(availableNow);
  }, [availableNow, state.loading, state.failed]);

  if (state.loading) {
    return (
      <div className="space-y-3 py-2" aria-label="Loading officers">
        {[0, 1].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded-md bg-ink-900/5" />
        ))}
      </div>
    );
  }
  if (state.failed) return <p className="py-2 text-sm text-vermilion-700">Could not load this office. Please try again.</p>;

  const officers = [...state.officers].sort((a, b) => (STATUS_ORDER[a.currentStatus] ?? 9) - (STATUS_ORDER[b.currentStatus] ?? 9));
  const lunch = state.office?.timings?.lunchBreakTiming;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          {state.office?.timings?.workingHours}
          {lunch && ` · Lunch ${lunch}`}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${connected ? 'bg-crop-500' : 'bg-ink-300'}`} />
          {connected ? 'Updates live' : 'Connecting…'}
        </span>
      </div>

      {officers.length === 0 ? (
        <p className="py-2 text-sm text-ink-600">No officers are listed for this office yet.</p>
      ) : (
        <ul className="divide-y divide-ink-900/10 rounded-lg border border-ink-900/10 bg-white">
          {officers.map((o) => (
            <li key={o._id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-900">{o.name}</p>
                  <p className="truncate text-sm text-ink-500">
                    {o.designation}
                    {o.statusNote && <span className="text-ink-700"> · “{o.statusNote}”</span>}
                  </p>
                </div>
                <StatusBadge status={o.currentStatus} />
              </div>
              {o.currentStatus === 'Working' && <ReportWarning reports={o.absenceReports} />}
              <ReportAbsence officer={o} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ---------- page ---------- */

const LandingPage = () => {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounced(query.trim());
  const [offices, setOffices] = useState(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState(null);
  const near = useNearMe();

  useEffect(() => {
    let active = true;
    const load = () =>
      api
        .get('/public/offices', { params: debouncedQuery ? { q: debouncedQuery } : {} })
        .then(({ data }) => {
          if (!active) return;
          setOffices(Array.isArray(data) ? data : []);
          setFailed(false);
        })
        .catch(() => active && setFailed(true));
    load();
    // Keep the "x of y in" counts fresh without a page reload
    const t = setInterval(load, 60000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [debouncedQuery]);

  const list = useMemo(() => {
    if (!offices) return null;
    const withDistance = offices.map((o) => {
      const gps = o.location?.gpsCoordinates;
      return { ...o, km: near.coords && gps?.lat != null ? distanceKm(near.coords, gps) : null };
    });
    if (near.coords) return withDistance.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
    // Without a location, offices with someone in come first
    return withDistance.sort((a, b) => (b.availableCount > 0) - (a.availableCount > 0) || a.officeName.localeCompare(b.officeName));
  }, [offices, near.coords]);

  const totals = useMemo(
    () => (offices || []).reduce((acc, o) => ({ available: acc.available + (o.availableCount || 0), offices: acc.offices + 1 }), { available: 0, offices: 0 }),
    [offices]
  );

  const nearLabel = { locating: 'Finding you…', ready: 'Nearest first', denied: 'Location blocked', unavailable: 'Location unavailable' }[near.status] || 'Offices near me';

  return (
    <div className="min-h-screen bg-paper-100">
      <TricolourBar />

      {/* ---------- Header ---------- */}
      <header className="border-b border-ink-900/10 bg-paper-50">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          {user ? (
            <Button to={homeFor(user.role)} size="sm">
              My dashboard
            </Button>
          ) : (
            <nav className="flex items-center gap-1 sm:gap-2" aria-label="Sign in">
              <Link to="/officer/login" className="hidden min-h-[40px] items-center rounded px-2 text-sm font-semibold text-ink-600 hover:text-ink-900 sm:inline-flex">
                Officer login
              </Link>
              <Button to="/citizen/login" size="sm" variant="secondary">
                Sign in
              </Button>
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* ---------- Search ---------- */}
        <section className="pb-6 pt-10 sm:pt-14">
          <h1 className="font-serif text-3xl font-semibold leading-tight text-ink-900 sm:text-5xl">Is the officer in today?</h1>
          <p className="mt-3 max-w-2xl text-base text-ink-600 sm:text-lg">Check live, before you leave home. Free, and no sign-in needed.</p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search offices</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-400" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Office, village, mandal or PIN code"
                className="h-14 w-full rounded-lg border border-ink-900/20 bg-white pl-12 pr-11 text-base text-ink-900 shadow-sm outline-none placeholder:text-ink-400 focus:border-forest-600 focus:ring-2 focus:ring-forest-600/20"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-ink-400 hover:text-ink-700"
                  aria-label="Clear search"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </label>
            <Button
              type="button"
              size="lg"
              variant={near.status === 'ready' ? 'primary' : 'secondary'}
              icon={LocateFixed}
              onClick={near.status === 'ready' ? near.clear : near.locate}
              loading={near.status === 'locating'}
              className="whitespace-nowrap sm:w-56"
            >
              {nearLabel}
            </Button>
          </div>
          {near.status === 'denied' && <p className="mt-2 text-sm text-ink-500">Allow location in your browser settings to sort offices by distance.</p>}
        </section>

        {/* ---------- Results ---------- */}
        <section aria-label="Offices" className="pb-14">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-ink-500">{debouncedQuery ? 'Results' : 'Offices'}</h2>
            {list && (
              <p className="text-sm text-ink-600">
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-crop-500 align-middle" />
                {totals.available} officer{totals.available === 1 ? '' : 's'} available now
              </p>
            )}
          </div>

          {failed && !list ? (
            <p className="rounded-lg border border-vermilion-200 bg-vermilion-50 px-4 py-3 text-sm text-vermilion-700">The service is not reachable right now. Please try again shortly.</p>
          ) : !list ? (
            <div className="space-y-3" aria-label="Loading offices">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-lg bg-ink-900/5" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="rounded-lg border border-dashed border-ink-900/20 bg-paper-50 px-6 py-10 text-center">
              <p className="font-semibold text-ink-900">No offices match “{debouncedQuery}”</p>
              <p className="mt-1 text-sm text-ink-500">Try a district, mandal, village or PIN code instead.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {list.map((o) => {
                const open = openId === o._id;
                const someoneIn = o.availableCount > 0;
                return (
                  <li key={o._id} className={`overflow-hidden rounded-lg border bg-paper-50 ${open ? 'border-forest-600/40 shadow-sm' : 'border-ink-900/10'}`}>
                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : o._id)}
                      aria-expanded={open}
                      className="flex w-full items-center gap-4 px-4 py-4 text-left hover:bg-white sm:px-5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[17px] font-semibold text-ink-900">{o.officeName}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-ink-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          <span className="truncate">{placeOf(o)}</span>
                          {o.km != null && <span className="shrink-0 font-semibold text-ink-700">· {formatKm(o.km)}</span>}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`text-sm font-bold ${someoneIn ? 'text-forest-700' : 'text-ink-500'}`}>
                          {o.officerCount === 0 ? 'No officers listed' : `${o.availableCount} of ${o.officerCount} in`}
                        </p>
                        <p className={`text-xs ${someoneIn ? 'text-crop-700' : 'text-ink-400'}`}>{someoneIn ? 'Available now' : 'No one at desk'}</p>
                      </div>
                      <ChevronDown className={`h-5 w-5 shrink-0 text-ink-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
                    </button>
                    {open && (
                      <div className="border-t border-ink-900/10 px-4 pb-4 pt-3 sm:px-5">
                        <OfficeRoster
                          officeId={o._id}
                          onAvailableChange={(n) => setOffices((prev) => prev.map((x) => (x._id === o._id ? { ...x, availableCount: n } : x)))}
                        />
                        {!user && (
                          <p className="mt-3 text-sm text-ink-500">
                            <Link to="/citizen/register" className="font-semibold text-forest-700 hover:underline">
                              Create a free account
                            </Link>{' '}
                            to pin offices and browse them on a map.
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ---------- How it works ---------- */}
        <section className="border-t border-ink-900/10 py-10" aria-label="How it works">
          <ol className="grid gap-6 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-700 text-sm font-bold text-paper-50">{i + 1}</span>
                <div>
                  <p className="font-semibold text-ink-900">{s.title}</p>
                  <p className="text-sm text-ink-600">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-ink-900/10 bg-paper-50">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} GovConnect · Live availability of public officers</p>
          <nav className="flex gap-4" aria-label="Staff">
            <Link to="/officer/login" className="hover:text-ink-900">
              Officer login
            </Link>
            <Link to="/admin/login" className="hover:text-ink-900">
              Admin console
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
