import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, LogIn } from 'lucide-react';
import api from '../services/api';
import { useOfficeLive } from '../services/socket';
import { useAuth, homeFor } from '../context/AuthContext';
import { AuroraBackground, Seal, TricolourBar } from '../components/layout/Brand';
import { FlapStatus, Ticker } from '../components/ui/Classic';
import Button from '../components/ui/Button';

/* ---------- static content ---------- */

const SAMPLE_BOARD = {
  office: { officeName: 'Mandal Revenue Office', location: { mandal: 'Tenali', district: 'Guntur' } },
  officers: [
    { _id: 's1', name: 'A. Reddy', designation: 'Mandal Revenue Officer', currentStatus: 'Working' },
    { _id: 's2', name: 'R. Kumar', designation: 'Deputy Tahsildar', currentStatus: 'Field Duty' },
    { _id: 's3', name: 'S. Khan', designation: 'Senior Assistant', currentStatus: 'On Break' },
    { _id: 's4', name: 'L. Devi', designation: 'Village Revenue Officer', currentStatus: 'Working' },
    { _id: 's5', name: 'P. Naidu', designation: 'Junior Assistant', currentStatus: 'Inactive' },
  ],
  sample: true,
};

const NOTICES = [
  {
    no: 'I',
    title: 'For citizens',
    text: 'Search any office by name, village, mandal or PIN code and see, in real time, which officers are at their desks before you travel.',
    actions: [
      { to: '/citizen/register', label: 'Register', primary: true },
      { to: '/citizen/login', label: 'Sign in' },
    ],
    tilt: '-rotate-[0.6deg]',
  },
  {
    no: 'II',
    title: 'For officers',
    text: 'Begin each shift with a GPS-verified, photographed check-in. Mark field duty or a break, and the public register updates at once.',
    actions: [{ to: '/officer/login', label: 'Officer sign-in', primary: true }],
    tilt: 'rotate-[0.4deg]',
  },
  {
    no: 'III',
    title: 'For administrators',
    text: 'Maintain offices and their locations, issue officer invitations, and audit daily attendance with photographs and shift records.',
    actions: [{ to: '/admin/login', label: 'Admin console', primary: true }],
    tilt: '-rotate-[0.3deg]',
  },
];

const STEPS = [
  {
    title: 'Find your office',
    text: 'Look up the office you need by its name, the village or mandal it serves, or simply its PIN code. Browse as a list, a district-by-district chart, or on the map.',
  },
  {
    title: 'Read the live board',
    text: 'Every officer appears with a status that changes the moment they check in, step out on field duty or take a break, together with any note they have left for the public.',
  },
  {
    title: 'Visit at the right hour',
    text: 'Pin the offices you rely on and plan your visit for when the officer you need is at the desk. No wasted journeys, no waiting on chance.',
  },
];

const dateline = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- departure board ---------- */

const useClock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  return now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
};

const BoardSkeleton = () => (
  <ul className="divide-y divide-paper-100/10" aria-hidden>
    {[0, 1, 2, 3, 4].map((i) => (
      <li key={i} className="flex items-center justify-between gap-4 py-3.5">
        <span className="h-4 w-32 animate-pulse rounded bg-paper-100/10" />
        <span className="h-6 w-40 animate-pulse rounded bg-paper-100/10" />
      </li>
    ))}
  </ul>
);

/**
 * A station-style board for one real office, updated live over WebSockets.
 * Falls back to a clearly labelled sample if there is no data yet.
 */
const DepartureBoard = ({ offices }) => {
  const clock = useClock();
  const target = useMemo(() => {
    if (!offices?.length) return null;
    return [...offices].sort((a, b) => (b.officerCount || 0) - (a.officerCount || 0))[0];
  }, [offices]);

  const [detail, setDetail] = useState({ id: null, officers: [], failed: false });

  useEffect(() => {
    if (!target?._id) return undefined;
    let active = true;
    api
      .get(`/public/offices/${target._id}`)
      .then(({ data }) => {
        if (!active) return;
        const officers = Object.values(data.departments || {}).flat();
        setDetail({ id: target._id, office: data.officeData, officers, failed: false });
      })
      .catch(() => active && setDetail({ id: target._id, officers: [], failed: true }));
    return () => {
      active = false;
    };
  }, [target]);

  const connected = useOfficeLive(detail.id && !detail.failed ? detail.id : null, (payload) => {
    setDetail((prev) => ({
      ...prev,
      officers: prev.officers.map((o) =>
        o._id === payload.officerId ? { ...o, currentStatus: payload.status, statusNote: payload.statusNote } : o
      ),
    }));
  });

  const loading = offices === null || (target && detail.id !== target._id);
  const useSample = !loading && (!target || detail.failed || detail.officers.length === 0);
  const board = useSample ? SAMPLE_BOARD : { office: detail.office || target, officers: detail.officers };
  const rows = (board.officers || []).slice(0, 7);
  const place = [board.office?.location?.mandal, board.office?.location?.district].filter(Boolean).join(' · ');

  return (
    <section
      aria-label="Live office board"
      className="relative overflow-hidden rounded-xl border-[6px] border-forest-900 bg-forest-950 text-paper-100 shadow-[0_2px_0_#0b1d12,0_28px_48px_-28px_rgba(11,29,18,.7)]"
    >
      {/* Board header */}
      <div className="flex items-start justify-between gap-3 border-b border-paper-100/10 px-4 pb-3 pt-4 sm:px-5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-brass-300">Office board</p>
          <h3 className="mt-1 truncate font-mono text-[15px] font-semibold uppercase tracking-[0.08em] text-paper-50 sm:text-base">
            {loading ? 'Loading office…' : board.office?.officeName}
          </h3>
          {place && !loading && <p className="mt-0.5 truncate font-mono text-[11px] uppercase tracking-[0.16em] text-paper-100/50">{place}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-xl font-semibold tabular text-brass-200">{clock}</p>
          <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em]">
            <span className="relative flex h-2 w-2">
              {(connected || useSample) && <span className="absolute inline-flex h-full w-full animate-ping2 rounded-full bg-crop-400 opacity-70" />}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${connected || useSample ? 'bg-crop-400' : 'bg-paper-100/30'}`} />
            </span>
            <span className={connected ? 'text-crop-300' : 'text-paper-100/50'}>{useSample ? 'Sample' : connected ? 'Live' : 'Connecting'}</span>
          </p>
        </div>
      </div>

      {/* Column headings */}
      <div className="hidden justify-between px-5 pt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-paper-100/40 sm:flex">
        <span>Officer</span>
        <span>Status</span>
      </div>

      <div className="px-4 pb-2 sm:px-5">
        {loading ? (
          <BoardSkeleton />
        ) : (
          <ul className="divide-y divide-paper-100/10">
            {rows.map((o) => (
              <li key={o._id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p className="truncate font-serif text-[17px] font-semibold text-paper-50">{o.name}</p>
                  <p className="truncate text-xs text-paper-100/50">{o.designation}</p>
                </div>
                <FlapStatus status={o.currentStatus} className="shrink-0" />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-paper-100/10 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-paper-100/45 sm:px-5">
        <span>{useSample ? 'Illustrative board' : 'Statuses change as officers check in'}</span>
        {!useSample && !loading && <span className="shrink-0 tabular">{board.officers.length} on roll</span>}
      </div>
    </section>
  );
};

/* ---------- page ---------- */

const LandingPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [offices, setOffices] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/public/stats')
      .then(({ data }) => active && setStats(data))
      .catch(() => {});
    api
      .get('/public/offices')
      .then(({ data }) => active && setOffices(Array.isArray(data) ? data : []))
      .catch(() => active && setOffices([]));
    return () => {
      active = false;
    };
  }, []);

  const tickerItems = useMemo(() => {
    const items = [];
    if (stats) {
      items.push(`${stats.offices} offices on the register`);
      items.push(`${stats.workingNow} officers at their desks right now`);
      items.push(`${stats.onFieldDuty} officers out on field duty`);
      items.push(`${stats.officers} officers registered`);
    }
    for (const o of (offices || []).slice(0, 8)) {
      const where = o.location?.district ? `, ${o.location.district}` : '';
      items.push(`${o.officeName}${where}: ${o.availableCount || 0} of ${o.officerCount || 0} available`);
    }
    return items.length ? items : ['Live availability of public officers', 'Geofenced, photo-verified attendance', 'Open to every citizen, free of charge'];
  }, [stats, offices]);

  const figures = [
    { label: 'Offices listed', value: stats?.offices },
    { label: 'Officers registered', value: stats?.officers },
    { label: 'At their desks', value: stats?.workingNow },
    { label: 'On field duty', value: stats?.onFieldDuty },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <AuroraBackground />
      <TricolourBar />

      {/* ---------- Top strip ---------- */}
      <div className="border-b border-ink-900/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-500 sm:px-6">
          <span className="hidden truncate font-serif text-[13px] normal-case italic tracking-normal text-ink-600 sm:inline">{dateline()}</span>
          <span className="inline-flex items-center gap-1.5 sm:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-crop-500" /> Live edition
          </span>
          <nav className="flex items-center gap-1" aria-label="Quick links">
            <span className="hidden items-center gap-1.5 pr-3 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-crop-500" /> Live edition
            </span>
            {user ? (
              <Link to={homeFor(user.role)} className="inline-flex min-h-[40px] items-center rounded px-2 text-forest-700 hover:text-forest-900">
                Open my register
              </Link>
            ) : (
              <>
                <Link to="/officer/login" className="inline-flex min-h-[40px] items-center rounded px-2 hover:text-ink-900">
                  Officers
                </Link>
                <span className="text-ink-300">|</span>
                <Link to="/admin/login" className="inline-flex min-h-[40px] items-center rounded px-2 hover:text-ink-900">
                  Admin
                </Link>
                <span className="text-ink-300">|</span>
                <Link to="/citizen/login" className="inline-flex min-h-[40px] items-center rounded px-2 text-forest-700 hover:text-forest-900">
                  Sign in
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>

      {/* ---------- Nameplate ---------- */}
      <header className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10">
        <div className="double-rule py-5 text-center sm:py-7">
          <div className="flex items-center justify-center gap-3 sm:gap-5">
            <Seal size={56} className="hidden shrink-0 sm:block" />
            <Seal size={40} className="shrink-0 sm:hidden" />
            <h1 className="font-serif text-[34px] font-semibold leading-none tracking-tight text-ink-900 sm:text-6xl lg:text-7xl">
              The GovConnect <em className="font-normal italic text-forest-700">Register</em>
            </h1>
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.24em] text-ink-500 sm:text-[11px] sm:tracking-[0.3em]">
            Live availability of public officers <span className="mx-2 text-brass-500">◆</span> Open to every citizen
          </p>
        </div>
      </header>

      {/* ---------- Ticker ---------- */}
      <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
        <div className="flex items-stretch overflow-hidden rounded-md bg-forest-800 text-paper-100">
          <span className="flex shrink-0 items-center bg-brass-400 px-3 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-forest-950">Latest</span>
          <Ticker items={tickerItems} className="min-w-0 flex-1 py-2.5 pl-4" />
        </div>
      </div>

      <main>
        {/* ---------- Lead story + live board ---------- */}
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-16">
          <div className="min-w-0 animate-fade-up">
            <p className="eyebrow">Leading today</p>
            <h2 className="serif-title mt-3 text-[40px] leading-[1.04] sm:text-6xl">
              Know who is at the desk <em className="font-normal italic text-forest-700">before</em> you leave home.
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-700 first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-serif first-letter:text-6xl first-letter:font-semibold first-letter:leading-[0.8] first-letter:text-forest-700">
              GovConnect keeps a live, public register of government officers. Each one checks in at the office with a location-verified photograph, and
              their status reaches you the moment it changes. No wasted journeys, no guesswork.
            </p>
            <p className="mt-6 border-t border-ink-900/10 pt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-500">
              Published continuously · Free for citizens · Secured by design
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button to="/citizen/register" size="lg" iconRight={ArrowRight}>
                Find an office
              </Button>
              <Button to="/citizen/login" size="lg" variant="secondary" icon={LogIn}>
                I have an account
              </Button>
            </div>
          </div>

          <div className="min-w-0 lg:pt-8">
            <DepartureBoard offices={offices} />
          </div>
        </section>

        {/* ---------- Ledger figures ---------- */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-label="Register figures">
          <div className="grid grid-cols-2 border-y-[3px] border-double border-ink-900/25 md:grid-cols-4">
            {figures.map(({ label, value }, i) => (
              <div
                key={label}
                className={`px-4 py-6 text-center ${i % 2 === 1 ? 'border-l border-ink-900/15' : ''} ${i >= 2 ? 'border-t border-ink-900/15 md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''}`}
              >
                <p className="font-serif text-4xl font-semibold tabular text-ink-900 sm:text-5xl">{value ?? '—'}</p>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-ink-500 sm:text-[11px]">{label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- Notices ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="text-center">
            <p className="eyebrow">Public notices</p>
            <h2 className="serif-title mt-2 text-3xl sm:text-4xl">Three desks, one register</h2>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3 md:gap-6">
            {NOTICES.map((n) => (
              <article
                key={n.no}
                className={`relative rounded-lg border border-ink-900/15 bg-paper-50 px-6 pb-6 pt-8 shadow-[0_1px_0_rgba(29,29,25,.06),0_18px_32px_-24px_rgba(29,29,25,.4)] transition-transform duration-300 hover:rotate-0 ${n.tilt}`}
              >
                {/* brass pin */}
                <span className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-brass-700 bg-brass-400 shadow-[0_2px_0_rgba(0,0,0,.25)]" aria-hidden />
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-500">Notice No. {n.no}</p>
                <h3 className="serif-title mt-2 border-b border-ink-900/10 pb-3 text-2xl">{n.title}</h3>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-700">{n.text}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {n.actions.map((a) => (
                    <Button key={a.to} to={a.to} size="sm" variant={a.primary ? 'primary' : 'secondary'} className="h-10" iconRight={a.primary ? ArrowRight : undefined}>
                      {a.label}
                    </Button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section className="border-y border-ink-900/10 bg-paper-50/70">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="flex flex-col items-start justify-between gap-4 border-b-[3px] border-double border-ink-900/20 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">A plain guide</p>
                <h2 className="serif-title mt-2 text-3xl sm:text-4xl">How the register works</h2>
              </div>
              <p className="max-w-sm text-sm text-ink-600">Three steps, no paperwork. The register is free and open to every citizen.</p>
            </div>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-ink-900/15">
              {STEPS.map((s, i) => (
                <li key={s.title} className="md:px-8 md:first:pl-0 md:last:pr-0">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-crop-700">No. {i + 1}</p>
                  <h3 className="serif-title mt-2 text-2xl">{s.title}</h3>
                  <p className="mt-4 leading-relaxed text-ink-700 first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-[0.8] first-letter:text-forest-700">
                    {s.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      {/* ---------- Colophon ---------- */}
      <footer className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center gap-6 text-center md:flex-row md:items-start md:justify-between md:text-left">
          <div className="flex flex-col items-center gap-4 md:flex-row md:items-start">
            <Seal size={64} className="shrink-0" />
            <div>
              <p className="font-serif text-xl font-semibold text-ink-900">The GovConnect Register</p>
              <p className="mt-1 max-w-sm text-sm text-ink-600">A live, public record of officer availability at government offices.</p>
            </div>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-ink-700" aria-label="Footer">
            <Link to="/citizen/register" className="inline-flex min-h-[40px] items-center hover:text-forest-700">
              Citizens
            </Link>
            <Link to="/officer/login" className="inline-flex min-h-[40px] items-center hover:text-forest-700">
              Officers
            </Link>
            <Link to="/admin/login" className="inline-flex min-h-[40px] items-center gap-1.5 hover:text-forest-700">
              <BookOpen className="h-4 w-4" /> Admin console
            </Link>
          </nav>
        </div>
        <p className="mt-8 border-t border-ink-900/10 pt-5 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-ink-400">
          © {new Date().getFullYear()} GovConnect · Published live
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;
