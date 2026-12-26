import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Users,
  Radio,
  MapPinned,
  Camera,
  TimerReset,
  ShieldCheck,
  Smartphone,
  Search,
  UserCheck,
  BadgeCheck,
  LockKeyhole,
  Activity,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth, homeFor } from '../context/AuthContext';
import { AuroraBackground, Logo, TricolourBar } from '../components/layout/Brand';
import Button from '../components/ui/Button';
import { Card, Skeleton, StatusBadge, Avatar, LiveDot } from '../components/ui/Feedback';

const FEATURES = [
  { icon: Radio, title: 'Real-time status', text: 'See who is available, on field duty or on break the moment it changes. No refreshing needed.' },
  { icon: MapPinned, title: 'GPS geofenced check-in', text: 'Officers can only check in when they are physically at their office.' },
  { icon: Camera, title: 'Selfie verification', text: 'Every check-in captures a live photo, so attendance cannot be faked.' },
  { icon: TimerReset, title: 'Automatic check-out', text: 'Shifts close on their own at the declared end time, so the roster never goes stale.' },
  { icon: ShieldCheck, title: 'Secure role-based access', text: 'Citizens, officers, office admins and super admins each see only what they should.' },
  { icon: Smartphone, title: 'Built for mobile', text: 'Fast, responsive and touch-friendly on any phone, tablet or desktop.' },
];

const STEPS = [
  { icon: Search, title: 'Find your office', text: 'Search by name, district, mandal, village or PIN code.' },
  { icon: Activity, title: 'Check live availability', text: 'Browse the roster by department, with live status and notes.' },
  { icon: UserCheck, title: 'Visit at the right time', text: 'Save favourites and go when the officer you need is in.' },
];

const PREVIEW = [
  { name: 'Anitha Reddy', role: 'Mandal Revenue Officer', status: 'Working' },
  { name: 'Ravi Kumar', role: 'Deputy Tahsildar', status: 'Field Duty' },
  { name: 'Sameer Khan', role: 'Senior Assistant', status: 'On Break' },
  { name: 'Lakshmi Devi', role: 'Village Revenue Officer', status: 'Working' },
];

const StatItem = ({ label, value, loading }) => (
  <div className="px-4 py-5 text-center sm:px-6">
    {loading ? <Skeleton className="mx-auto h-9 w-16" /> : <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-4xl">{value ?? '—'}</p>}
    <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500 sm:text-[13px]">{label}</p>
  </div>
);

const LandingPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/public/stats')
      .then(({ data }) => active && setStats(data))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <AuroraBackground />

      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <TricolourBar />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 md:inline-flex">
              Features
            </a>
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:text-slate-900 md:inline-flex">
              How it works
            </a>
            {user ? (
              <Button to={homeFor(user.role)} size="sm" iconRight={ArrowRight}>
                Open dashboard
              </Button>
            ) : (
              <>
                <Link to="/officer/login" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:inline-flex">
                  Officer sign in
                </Link>
                <Button to="/citizen/login" size="sm" variant="secondary">
                  Sign in
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.1fr_.9fr] lg:pb-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
              <LiveDot status="Working" size="h-2 w-2" /> Live public service transparency
            </span>
            <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
              Know who&apos;s in <br className="hidden sm:block" />
              <span className="text-gradient">before you go.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-500">
              GovConnect shows which government officers are available right now, in real time. No more wasted trips, no more guessing. Just
              transparent, accountable public service.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button to="/citizen/register" size="lg" iconRight={ArrowRight}>
                Find an office
              </Button>
              <Button to="/officer/login" size="lg" variant="secondary" icon={BadgeCheck}>
                Officer sign in
              </Button>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
              <LockKeyhole className="h-4 w-4 text-emerald-700" /> Free for citizens · Secure by design
            </p>
          </div>

          {/* Live roster preview */}
          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:150ms] lg:max-w-none">
            <div className="absolute -inset-6 rounded-[2rem] bg-brand-gradient opacity-20 blur-3xl" aria-hidden />
            <Card className="relative animate-float rounded-3xl p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Mandal Revenue Office</p>
                  <p className="mt-1 truncate text-lg font-bold text-slate-900">Tenali, Guntur</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  <LiveDot status="Working" size="h-1.5 w-1.5" /> Live
                </span>
              </div>
              <ul className="mt-4 space-y-2.5">
                {PREVIEW.map((p, i) => (
                  <li
                    key={p.name}
                    className="flex animate-fade-up items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                    style={{ animationDelay: `${300 + i * 120}ms` }}
                  >
                    <Avatar name={p.name} size="h-10 w-10 text-xs" status={p.status} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
                      <p className="truncate text-xs text-slate-500">{p.role}</p>
                    </div>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-center text-xs text-slate-500">Updated just now · Revenue department</p>
            </Card>
            <div className="glass absolute -bottom-5 -left-3 hidden animate-float items-center gap-2.5 rounded-2xl px-4 py-3 [animation-delay:-3s] sm:flex">
              <MapPinned className="h-5 w-5 text-accent-700" />
              <div>
                <p className="text-xs font-semibold text-slate-900">Checked in on-site</p>
                <p className="text-[11px] text-slate-500">within 100 m geofence</p>
              </div>
            </div>
          </div>
        </section>

        {/* Stats strip */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6" aria-label="Live platform statistics">
          <Card className="grid grid-cols-2 divide-slate-100 rounded-3xl md:grid-cols-4 md:divide-x [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-slate-100 md:[&>*:nth-child(-n+2)]:border-b-0">
            <StatItem label="Offices listed" value={stats?.offices} loading={loading} />
            <StatItem label="Officers registered" value={stats?.officers} loading={loading} />
            <StatItem label="Available now" value={stats?.workingNow} loading={loading} />
            <StatItem label="On field duty" value={stats?.onFieldDuty} loading={loading} />
          </Card>
        </section>

        {/* Portals */}
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6" aria-labelledby="portals-title">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-700">One platform, three portals</p>
            <h2 id="portals-title" className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Choose how you connect
            </h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <Card hover className="group flex flex-col p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-glow">
                <Users className="h-6 w-6 text-white" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-slate-900">Citizens</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">Search offices near you and check, in real time, who is available before you make the trip.</p>
              <div className="mt-7 flex gap-2">
                <Button to="/citizen/register" size="sm" iconRight={ArrowRight}>
                  Create account
                </Button>
                <Button to="/citizen/login" size="sm" variant="ghost">
                  Sign in
                </Button>
              </div>
            </Card>
            <Card hover className="group flex flex-col p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-400 to-emerald-400 shadow-glow-teal">
                <BadgeCheck className="h-6 w-6 text-white" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-slate-900">Officers</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">Check in with GPS and a selfie, share your live duty status, and keep a clean attendance record.</p>
              <div className="mt-7">
                <Button to="/officer/login" size="sm" variant="success" iconRight={ArrowRight}>
                  Officer sign in
                </Button>
              </div>
            </Card>
            <Card hover className="group flex flex-col p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-500">
                <ShieldCheck className="h-6 w-6 text-white" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-slate-900">Administrators</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">Manage offices, invite officers, review attendance and monitor live operations across your jurisdiction.</p>
              <div className="mt-7">
                <Button to="/admin/login" size="sm" variant="secondary" iconRight={ArrowRight}>
                  Admin console
                </Button>
              </div>
            </Card>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-y border-slate-200 bg-slate-50 py-24" aria-labelledby="features-title">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-700">Features</p>
              <h2 id="features-title" className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Accountability, <span className="text-gradient">built in</span>
              </h2>
              <p className="mt-4 text-slate-500">Every part of GovConnect is designed to make public service trustworthy and easy to use.</p>
            </div>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <Card key={title} hover className="p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-gradient-to-br from-brand-100 to-accent-100">
                    <Icon className="h-5 w-5 text-brand-700" />
                  </div>
                  <h3 className="mt-5 font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6" aria-labelledby="how-title">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-700">How it works</p>
            <h2 id="how-title" className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Three steps to a wasted-trip-free visit
            </h2>
          </div>
          <ol className="relative mt-14 grid gap-8 md:grid-cols-3">
            <div className="absolute left-[16%] right-[16%] top-7 hidden h-px bg-gradient-to-r from-brand-500/0 via-brand-400/40 to-accent-400/0 md:block" aria-hidden />
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative text-center">
                <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
                  <Icon className="h-6 w-6 text-white" />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-white text-xs font-extrabold text-brand-700 shadow">
                    {i + 1}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm text-slate-500">{text}</p>
              </li>
            ))}
          </ol>

          <div className="relative mt-20 overflow-hidden rounded-3xl bg-brand-gradient p-8 text-center shadow-glow sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" aria-hidden />
            <Sparkles className="relative mx-auto h-8 w-8 text-white/90" />
            <h2 className="relative mt-4 text-2xl font-extrabold text-white sm:text-3xl">Ready to see your local office live?</h2>
            <p className="relative mx-auto mt-3 max-w-lg text-white/80">Create a free citizen account in under a minute.</p>
            <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button to="/citizen/register" size="lg" variant="secondary" iconRight={ArrowRight} className="border-transparent !text-brand-700">
                Get started free
              </Button>
              <Link
                to="/citizen/login"
                className="inline-flex h-14 items-center justify-center rounded-2xl border border-white/40 bg-white/10 px-7 font-semibold text-white transition hover:bg-white/20"
              >
                I already have an account
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <Logo />
            <p className="text-sm text-slate-500">Transparent, real-time public services.</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-500">
            <Link to="/citizen/login" className="transition hover:text-slate-900">
              Citizens
            </Link>
            <Link to="/officer/login" className="transition hover:text-slate-900">
              Officers
            </Link>
            <Link to="/admin/login" className="inline-flex items-center gap-1.5 transition hover:text-slate-900">
              <Building2 className="h-4 w-4" /> Admin console
            </Link>
          </div>
          <p className="text-xs text-slate-400">© {new Date().getFullYear()} GovConnect</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
