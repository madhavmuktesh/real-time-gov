import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCcw, MapPin, Clock, LogIn, LogOut, Briefcase, Navigation, Coffee, Send, Timer, ShieldCheck, PenLine } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDuration, formatTime, greeting, toLocalInputValue, statusMeta, timeAgo } from '../../lib/format';
import { useOfficeLive } from '../../services/socket';
import { Card, Alert, PageLoader } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { Stamp, Perforation } from '../../components/ui/Classic';

/* ---------- helpers ---------- */

const MAX_PHOTO_CHARS = 540 * 1024;
const MAX_SIDE = 640;

/** Closing time (minutes of day) from "09:00 AM - 05:00 PM", or null. */
const parseClosingMinutes = (text = '') => {
  const parts = text.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/gi);
  if (!parts || parts.length < 2) return null;
  const m = parts[1].match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
  let h = Number(m[1]);
  const meridiem = m[3]?.toUpperCase();
  if (meridiem === 'PM' && h < 12) h += 12;
  if (meridiem === 'AM' && h === 12) h = 0;
  return h * 60 + Number(m[2] || 0);
};

const defaultShiftEnd = (workingHours) => {
  const minEnd = Date.now() + 10 * 60 * 1000;
  const closing = parseClosingMinutes(workingHours);
  if (closing !== null) {
    const d = new Date();
    d.setHours(Math.floor(closing / 60), closing % 60, 0, 0);
    if (d.getTime() > minEnd) return toLocalInputValue(d);
  }
  return toLocalInputValue(Date.now() + 8 * 60 * 60 * 1000);
};

const getPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Location services are not supported on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos.coords),
      (err) => {
        const messages = {
          1: 'Location permission denied. Allow location access in your browser settings to check in.',
          2: 'Your location is unavailable. Move to an open area and try again.',
          3: 'Getting your location timed out. Please try again.',
        };
        reject(new Error(messages[err.code] || 'Unable to get your location.'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });

const useNow = (interval = 1000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
};

const dateline = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const STATUS_OPTIONS = [
  { value: 'Working', icon: Briefcase, hint: 'At my desk', tone: 'forest' },
  { value: 'Field Duty', icon: Navigation, hint: 'Out on official work', tone: 'brass' },
  { value: 'On Break', icon: Coffee, hint: 'Back shortly', tone: 'ink' },
];

const INKED = {
  forest: 'border-forest-700 text-forest-800 bg-forest-50',
  brass: 'border-brass-600 text-brass-800 bg-brass-50',
  ink: 'border-steel-600 text-steel-700 bg-steel-50',
};

/* ---------- form section ---------- */

const Section = ({ letter, title, done, children }) => (
  <section className="border-t border-ink-900/10 pt-5">
    <header className="mb-4 flex items-center gap-3">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold ${
          done ? 'border-forest-700 bg-forest-700 text-paper-50' : 'border-ink-900/25 text-ink-600'
        }`}
      >
        {letter}
      </span>
      <h3 className="text-[12px] font-bold uppercase tracking-[0.18em] text-ink-700">{title}</h3>
      {done && <span className="ml-auto font-mono text-[11px] font-semibold uppercase tracking-wider text-forest-700">Complete</span>}
    </header>
    {children}
  </section>
);

/** Passport-photo frame with corner registration marks. */
const PhotoFrame = ({ children }) => (
  <div className="relative w-full max-w-[300px] p-2">
    {['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2'].map((c) => (
      <span key={c} className={`pointer-events-none absolute h-5 w-5 border-forest-700 ${c}`} aria-hidden />
    ))}
    {children}
  </div>
);

/* ---------- check-in form (Form D-1) ---------- */

const CheckInForm = ({ office, radius, onCheckedIn }) => {
  const toast = useToast();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [shiftEnd, setShiftEnd] = useState(() => defaultShiftEnd(office?.timings?.workingHours));
  const [minShiftEnd] = useState(() => toLocalInputValue(Date.now() + 10 * 60 * 1000));
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState('');
  const [error, setError] = useState(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn]);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera is not supported in this browser. Use a recent version of Chrome, Safari or Firefox over HTTPS.');
      return;
    }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      setCameraOn(true);
    } catch (err) {
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in your browser settings and try again.'
          : err.name === 'NotFoundError'
            ? 'No camera was found on this device.'
            : 'Could not start the camera. Close other apps using it and try again.'
      );
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    // Mirror so the saved selfie matches the preview
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    let data = canvas.toDataURL('image/jpeg', 0.7);
    if (data.length > MAX_PHOTO_CHARS) data = canvas.toDataURL('image/jpeg', 0.5);
    if (data.length > MAX_PHOTO_CHARS) {
      setCameraError('The photo is too large. Please try again.');
      return;
    }
    setPhoto(data);
    stopCamera();
  };

  const retake = () => {
    setPhoto(null);
    startCamera();
  };

  const submit = async () => {
    setError(null);
    if (!photo) return setError('Section A: take your photograph first.');
    const end = new Date(shiftEnd);
    if (Number.isNaN(end.getTime()) || end.getTime() < Date.now() + 5 * 60 * 1000) {
      return setError('Section B: shift end must be at least a few minutes from now.');
    }

    setSubmitting(true);
    try {
      setPhase('Reading your location…');
      const coords = await getPosition();
      setPhase('Verifying with the register…');
      const { data } = await api.post('/officers/check-in', {
        lat: coords.latitude,
        lng: coords.longitude,
        accuracy: Math.round(coords.accuracy),
        expectedCheckOut: end.toISOString(),
        checkInPhotoUrl: photo,
        initialComment: note.trim() || undefined,
      });
      toast.success(data.message || 'Signed in for duty.');
      onCheckedIn(data.log);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
      setPhase('');
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-ink-900/15 bg-paper-50 shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-ink-900/10 bg-paper-200/60 px-5 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-600 sm:px-8">
        <span>Form D-1 · Daily attendance</span>
        <span className="hidden sm:inline">Not yet signed</span>
      </div>

      <div className="space-y-6 px-5 pb-7 pt-6 sm:px-8">
        <div className="border-b-[3px] border-double border-ink-900/20 pb-5">
          <h2 className="serif-title text-2xl sm:text-[28px]">Sign in for duty</h2>
          <p className="mt-1 text-sm text-ink-600">Complete all three sections. Your entry is recorded with time, photograph and location.</p>
        </div>

        <Section letter="A" title="Photograph" done={Boolean(photo)}>
          <Alert type="warning" className="mb-3">
            {cameraError}
          </Alert>
          <PhotoFrame>
            {photo ? (
              <div className="relative overflow-hidden rounded-sm border border-ink-900/15 bg-paper-200">
                <img src={photo} alt="Your attendance photograph" className="aspect-[4/5] w-full object-cover" />
                <Button size="sm" variant="secondary" icon={RefreshCcw} onClick={retake} className="absolute bottom-2 right-2">
                  Retake
                </Button>
              </div>
            ) : cameraOn ? (
              <div>
                <div className="overflow-hidden rounded-sm border border-ink-900/15 bg-ink-950">
                  <video ref={videoRef} autoPlay playsInline muted className="aspect-[4/5] w-full -scale-x-100 object-cover" />
                </div>
                <div className="mt-3 flex gap-2">
                  <Button icon={Camera} onClick={capture} className="flex-1">
                    Capture
                  </Button>
                  <Button variant="ghost" onClick={stopCamera}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={startCamera}
                className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-ink-900/25 bg-paper-100 text-ink-600 transition hover:border-forest-600 hover:bg-forest-50 hover:text-forest-800"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-forest-700 text-forest-700">
                  <Camera className="h-6 w-6" />
                </span>
                <span className="text-[12px] font-bold uppercase tracking-[0.16em]">Affix photograph</span>
                <span className="px-6 text-center text-xs text-ink-500">Opens your front camera</span>
              </button>
            )}
          </PhotoFrame>
        </Section>

        <Section letter="B" title="Hours of duty" done={Boolean(shiftEnd)}>
          <div className="grid max-w-xl gap-4 sm:grid-cols-2">
            <Input
              type="datetime-local"
              label="Shift ends at"
              icon={Clock}
              value={shiftEnd}
              min={minShiftEnd}
              onChange={(e) => setShiftEnd(e.target.value)}
              required
              hint="You'll be signed out automatically at this time."
            />
            <Input label="Remarks (optional)" icon={PenLine} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. Grievance day" />
          </div>
        </Section>

        <Section letter="C" title="Location verification" done={false}>
          <p className="mb-4 flex items-start gap-2 text-sm text-ink-600">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-crop-700" />
            <span>
              Your device location is checked against the register. You must be within <strong className="font-mono text-ink-900">{radius} m</strong> of{' '}
              {office?.officeName || 'your office'}.
            </span>
          </p>
          <Alert type="error" className="mb-4">
            {error}
          </Alert>
          <Button size="lg" icon={LogIn} loading={submitting} disabled={!photo} onClick={submit} className="w-full sm:w-auto">
            {submitting ? phase || 'Signing in…' : 'Sign in for duty'}
          </Button>
        </Section>
      </div>
    </div>
  );
};

/* ---------- duty card ---------- */

const DutyCard = ({ profile, log, status, statusNote: initialNote, onStatusChange, onLogChange, onCheckedOut }) => {
  const toast = useToast();
  const now = useNow(1000);
  const [selected, setSelected] = useState(status);
  const [statusNote, setStatusNote] = useState(initialNote || '');
  const [savingStatus, setSavingStatus] = useState(false);
  const [update, setUpdate] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [closingNote, setClosingNote] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  const start = new Date(log.checkInTime).getTime();
  const end = new Date(log.expectedCheckOut).getTime();
  const progress = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  const elapsedSec = Math.max(0, Math.floor((now - start) / 1000));
  const [hh, mm, ss] = [Math.floor(elapsedSec / 3600), Math.floor((elapsedSec % 3600) / 60), elapsedSec % 60].map((n) => String(n).padStart(2, '0'));

  const trail = (log.comments || '').split(' | ').filter(Boolean).reverse();

  const send = async (body) => {
    const { data } = await api.put('/officers/status', body);
    const { data: today } = await api.get('/officers/attendance/today');
    if (today.log) onLogChange(today.log);
    return data;
  };

  const saveStatus = async () => {
    setSavingStatus(true);
    try {
      const data = await send({ newStatus: selected, statusNote: statusNote.trim() });
      onStatusChange(data.officer.currentStatus, data.officer.statusNote);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingStatus(false);
    }
  };

  const saveUpdate = async (e) => {
    e.preventDefault();
    if (!update.trim()) return;
    setSavingUpdate(true);
    try {
      await send({ newStatus: status, statusNote: initialNote || '', updateComment: update.trim() });
      setUpdate('');
      toast.success('Entry added to the day book.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingUpdate(false);
    }
  };

  const checkOut = async () => {
    setCheckingOut(true);
    try {
      const { data } = await api.post('/officers/check-out', { closingComment: closingNote.trim() || undefined });
      toast.success(data.message || 'Signed out.');
      setConfirmOpen(false);
      onCheckedOut();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCheckingOut(false);
    }
  };

  const statusDirty = selected !== status || statusNote.trim() !== (initialNote || '');

  return (
    <div className="space-y-6">
      {/* The card */}
      <article className="relative overflow-hidden rounded-xl border border-ink-900/15 bg-paper-50 shadow-[0_1px_0_rgba(29,29,25,.06),0_24px_48px_-36px_rgba(29,29,25,.5)]">
        <header className="flex flex-wrap items-end justify-between gap-3 bg-forest-800 px-5 py-4 text-paper-100 sm:px-8">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-brass-300">Duty card · {new Date(log.checkInTime).toLocaleDateString('en-IN')}</p>
            <h2 className="mt-1 truncate font-serif text-2xl font-semibold">{profile?.name}</h2>
          </div>
          <div className="font-mono text-xs text-paper-100/75 sm:text-right">
            <p className="font-semibold text-paper-100">{profile?.employeeId}</p>
            <p className="max-w-[200px] truncate">{profile?.office?.officeName}</p>
          </div>
        </header>

        <div className="relative grid gap-6 px-5 pb-2 pt-6 sm:grid-cols-[1fr_auto] sm:px-8">
          <div>
            <p className="eyebrow">Time on duty</p>
            <p className="mt-2 font-mono text-5xl font-semibold tracking-tight text-ink-900 tabular sm:text-6xl">
              {hh}
              <span className="text-ink-300">:</span>
              {mm}
              <span className="text-2xl text-ink-400 sm:text-3xl">:{ss}</span>
            </p>
          </div>
          <div className="flex items-start sm:justify-end">
            <Stamp tone="forest" className="!px-4 !py-2 text-base">
              <span className="flex flex-col items-center leading-tight">
                <span>On duty</span>
                <span className="text-[11px] tracking-[0.12em]">{formatTime(log.checkInTime)}</span>
              </span>
            </Stamp>
          </div>
        </div>

        <div className="px-5 sm:px-8">
          {/* Ruled progress line, ticked every hour-ish */}
          <div className="relative mt-4 h-3 border-x border-ink-900/30">
            <div className="absolute inset-x-0 top-1/2 h-px bg-ink-900/20" />
            <div className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 bg-crop-500" style={{ width: `${progress}%` }} />
            {[25, 50, 75].map((t) => (
              <span key={t} className="absolute top-0 h-full w-px bg-ink-900/20" style={{ left: `${t}%` }} />
            ))}
          </div>
          <div className="mt-2 flex justify-between font-mono text-[11px] text-ink-500">
            <span>{Math.round(progress)}% of shift</span>
            <span>{now < end ? `${formatDuration(now, end)} remaining` : 'Shift time reached'}</span>
          </div>
        </div>

        <Perforation className="mt-5" />

        <div className="grid grid-cols-2 gap-4 px-5 pb-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:px-8">
          <div>
            <p className="label !mb-1">Checked in</p>
            <p className="font-mono text-lg font-semibold text-ink-900">{formatTime(log.checkInTime)}</p>
          </div>
          <div>
            <p className="label !mb-1">Shift ends</p>
            <p className="font-mono text-lg font-semibold text-ink-900">{formatTime(log.expectedCheckOut)}</p>
          </div>
          <div className="col-span-2 flex flex-wrap items-center gap-3 sm:col-span-1 sm:justify-end">
            {log.checkInLocation?.distanceMeters !== undefined && (
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-500">{log.checkInLocation.distanceMeters} m from office</span>
            )}
            <Button variant="danger" icon={LogOut} onClick={() => setConfirmOpen(true)}>
              Sign out
            </Button>
          </div>
        </div>
      </article>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Live status — rubber stamps */}
        <Card className="p-5 sm:p-6">
          <p className="eyebrow">Public notice</p>
          <h2 className="serif-title mt-1 text-xl">Live status</h2>
          <p className="mt-1 text-sm text-ink-600">Citizens see this instantly on the office board.</p>
          <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Status">
            {STATUS_OPTIONS.map(({ value, icon: Icon, hint, tone }) => {
              const active = selected === value;
              return (
                <button
                  key={value}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelected(value)}
                  className={`flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-md border-[3px] px-1.5 py-3 text-center transition ${
                    active ? `border-double ${INKED[tone]}` : 'border-dashed border-ink-900/15 bg-paper-50 text-ink-500 hover:border-ink-900/30 hover:text-ink-800'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em]">{statusMeta(value).label}</span>
                  <span className="hidden text-[10px] opacity-70 sm:block">{hint}</span>
                </button>
              );
            })}
          </div>
          <Input
            className="mt-5"
            label="Public note (optional)"
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            maxLength={140}
            placeholder="e.g. At collectorate meeting till 3 PM"
            hint={`${statusNote.length}/140`}
          />
          <Button className="mt-4" icon={Send} loading={savingStatus} disabled={!statusDirty} onClick={saveStatus}>
            Post status
          </Button>
        </Card>

        {/* Day book */}
        <Card className="flex flex-col p-5 sm:p-6">
          <p className="eyebrow">Day book</p>
          <h2 className="serif-title mt-1 text-xl">Today&apos;s entries</h2>
          <p className="mt-1 text-sm text-ink-600">Private work log, visible to your administrators.</p>
          <form onSubmit={saveUpdate} className="mt-5 space-y-3">
            <Textarea value={update} onChange={(e) => setUpdate(e.target.value)} maxLength={500} rows={2} placeholder="Write an entry…" aria-label="Work update" />
            <Button type="submit" variant="secondary" size="sm" icon={PenLine} loading={savingUpdate} disabled={!update.trim()}>
              Add entry
            </Button>
          </form>
          <ol className="mt-5 border-t-2 border-forest-700/25">
            {trail.map((entry, i) => {
              const idx = entry.indexOf(': ');
              const label = idx > 0 ? entry.slice(0, idx) : '';
              const text = idx > 0 ? entry.slice(idx + 2) : entry;
              return (
                <li key={`${i}-${entry}`} className="grid min-h-10 grid-cols-[minmax(0,110px)_1fr] items-baseline gap-3 border-b border-forest-700/10 py-2.5 text-sm">
                  <span className="truncate font-mono text-[11px] font-semibold uppercase tracking-wide text-crop-700" title={label}>
                    {label || '—'}
                  </span>
                  <span className="min-w-0 break-words text-ink-700">{text}</span>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => !checkingOut && setConfirmOpen(false)}
        onConfirm={checkOut}
        loading={checkingOut}
        danger={false}
        title="Sign out for the day?"
        confirmLabel="Sign out"
        description={
          <>
            You have been on duty for <strong className="font-mono text-ink-900">{formatDuration(log.checkInTime, now)}</strong>. Your status will switch to Off Duty.
          </>
        }
      >
        <textarea
          value={closingNote}
          onChange={(e) => setClosingNote(e.target.value)}
          maxLength={500}
          rows={2}
          className="field resize-none"
          placeholder="Closing remarks (optional)"
          aria-label="Closing note"
        />
      </ConfirmDialog>
    </div>
  );
};

/* ---------- page ---------- */

const Particular = ({ label, value, mono }) => (
  <div className="flex items-baseline gap-3 border-b border-dotted border-ink-900/20 py-2.5 last:border-0">
    <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-500">{label}</dt>
    <dd className={`ml-auto min-w-0 truncate text-right font-semibold text-ink-900 ${mono ? 'font-mono text-sm' : ''}`}>{value || '—'}</dd>
  </div>
);

const OfficerDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(
    () =>
      Promise.all([api.get('/officers/me'), api.get('/officers/attendance/today')])
        .then(([{ data: me }, { data: today }]) => {
          setProfile(me);
          setLog(today.log);
        })
        .catch((err) => setError(getErrorMessage(err)))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  // Citizens at the office can report this officer as "not at desk" while shown Available
  const officeId = profile?.office?._id || null;
  const myId = profile?._id;
  useOfficeLive(officeId, null, (payload) => {
    if (payload.officerId === myId) {
      setProfile((p) => ({ ...p, absenceReports: payload.count ? { count: payload.count, lastAt: payload.lastAt } : null }));
    }
  });

  const retry = () => {
    setError(null);
    setLoading(true);
    load();
  };

  if (loading) return <PageLoader label="Opening the duty register…" />;
  if (error)
    return (
      <Card className="mx-auto max-w-lg space-y-4 p-6">
        <Alert type="error" title="Couldn't load your duty register">
          {error}
        </Alert>
        <Button variant="secondary" icon={RefreshCcw} onClick={retry}>
          Try again
        </Button>
      </Card>
    );

  const office = profile?.office;
  const radius = profile?.geofenceRadiusMeters || 100;

  return (
    <div className="space-y-8">
      <header className="border-b-[3px] border-double border-ink-900/20 pb-6">
        <p className="eyebrow">Duty register</p>
        <h1 className="serif-title mt-2 text-3xl sm:text-5xl">
          {greeting()}, <em className="font-normal italic text-forest-700">{profile?.name?.split(' ')[0]}</em>
        </h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-600">
          <span className="font-semibold text-ink-800">{office?.officeName || 'No office assigned'}</span>
          <span className="text-ink-300">·</span>
          <span className="font-serif italic">{dateline()}</span>
        </p>
      </header>

      {log && profile.currentStatus === 'Working' && profile.absenceReports?.count > 0 && (
        <Alert type="warning" title="A citizen at the office could not find you at your desk">
          {profile.absenceReports.count === 1 ? 'One report' : `${profile.absenceReports.count} reports`}, latest {timeAgo(profile.absenceReports.lastAt)}. Citizens can see
          this on your public listing. If you have stepped out, set your status to Field Duty or On Break below — that clears the warning. Reports are reviewed by your
          office administrator.
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {log ? (
            <DutyCard
              key={log._id}
              profile={profile}
              log={log}
              status={profile.currentStatus === 'Inactive' ? 'Working' : profile.currentStatus}
              statusNote={profile.statusNote}
              onLogChange={setLog}
              onStatusChange={(currentStatus, statusNote) => setProfile((p) => ({ ...p, currentStatus, statusNote, absenceReports: null }))}
              onCheckedOut={() => {
                setLog(null);
                setProfile((p) => ({ ...p, currentStatus: 'Inactive', statusNote: '' }));
              }}
            />
          ) : (
            <CheckInForm
              office={office}
              radius={radius}
              onCheckedIn={(newLog) => {
                setLog(newLog);
                setProfile((p) => ({ ...p, currentStatus: 'Working', statusNote: '' }));
              }}
            />
          )}
        </div>

        <aside className="space-y-6">
          <Card className="p-5">
            <p className="eyebrow">Register entry</p>
            <h2 className="serif-title mt-1 text-lg">Particulars</h2>
            <dl className="mt-3">
              <Particular label="Employee ID" value={profile?.employeeId} mono />
              <Particular label="Designation" value={profile?.designation} />
              <Particular label="Department" value={profile?.department} />
            </dl>
          </Card>

          {office && (
            <Card className="p-5">
              <p className="eyebrow">Posted at</p>
              <h2 className="serif-title mt-1 text-lg">{office.officeName}</h2>
              <div className="mt-3 space-y-2.5 text-sm text-ink-600">
                <p className="flex gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  {office.contact?.officeAddress}
                </p>
                <p className="flex gap-2.5">
                  <Timer className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />
                  <span className="font-mono text-[13px]">{office.timings?.workingHours}</span>
                </p>
                <p className="flex gap-2.5 border-t border-ink-900/10 pt-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                  Sign-in is accepted only within {radius} m of this office.
                </p>
              </div>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
};

export default OfficerDashboard;
