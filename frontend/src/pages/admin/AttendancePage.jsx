import { Fragment, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ClipboardCheck, Download, Camera, ChevronDown, Building2, CalendarDays } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatTime, formatDuration } from '../../lib/format';
import { Card, Alert, Skeleton, EmptyState, Spinner } from '../../components/ui/Feedback';
import { Stamp } from '../../components/ui/Classic';
import { Masthead } from './Ledger';
import { Input, Select } from '../../components/ui/Field';
import { Modal } from '../../components/ui/Modal';
import Button from '../../components/ui/Button';

const todayValue = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Neutralise spreadsheet formula injection and escape quotes
const csvCell = (value) => {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

const AttendancePage = () => {
  const { isSuperAdmin, offices } = useOutletContext();
  const [date, setDate] = useState(todayValue);
  const [office, setOffice] = useState('');
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [photo, setPhoto] = useState(null); // { log, src, loading, error }
  const [now, setNow] = useState(() => Date.now());
  const [filterKey, setFilterKey] = useState('');

  // Show skeletons again whenever the filters change
  const currentKey = `${date}|${office}`;
  if (filterKey !== currentKey) {
    setFilterKey(currentKey);
    setLogs(null);
  }

  useEffect(() => {
    let active = true;
    const params = { date };
    if (isSuperAdmin && office) params.office = office;
    api
      .get('/admin/attendance', { params })
      .then(({ data }) => {
        if (!active) return;
        setLogs(data.logs || []);
        setError(null);
        setNow(Date.now());
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load attendance.'));
        setLogs([]);
      });
    return () => {
      active = false;
    };
  }, [date, office, isSuperAdmin]);

  const summary = useMemo(() => {
    const list = logs || [];
    return {
      total: list.length,
      onShift: list.filter((l) => !l.actualCheckOut).length,
      completed: list.filter((l) => l.actualCheckOut && !l.autoCheckedOut).length,
      auto: list.filter((l) => l.autoCheckedOut).length,
    };
  }, [logs]);

  const viewPhoto = async (log) => {
    setPhoto({ log, src: null, loading: true, error: null });
    try {
      const { data } = await api.get(`/admin/attendance/${log._id}/photo`);
      setPhoto({ log, src: data.photo, loading: false, error: null });
    } catch (err) {
      setPhoto({ log, src: null, loading: false, error: getErrorMessage(err, 'Failed to load photo.') });
    }
  };

  const exportCsv = () => {
    const header = ['Officer', 'Employee ID', 'Designation', 'Department', 'Office', 'Check-in', 'Expected check-out', 'Actual check-out', 'Duration', 'Distance (m)', 'Auto checked-out', 'Comments'];
    const rows = (logs || []).map((l) => [
      l.officerId?.name,
      l.officerId?.employeeId,
      l.officerId?.designation,
      l.officerId?.department,
      l.office?.officeName,
      new Date(l.checkInTime).toLocaleString('en-IN'),
      l.expectedCheckOut ? new Date(l.expectedCheckOut).toLocaleString('en-IN') : '',
      l.actualCheckOut ? new Date(l.actualCheckOut).toLocaleString('en-IN') : 'On shift',
      formatDuration(l.checkInTime, l.actualCheckOut || Date.now()),
      l.checkInLocation?.distanceMeters ?? '',
      l.autoCheckedOut ? 'Yes' : 'No',
      l.comments,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const chips = [
    { label: 'Entries', value: summary.total, cls: 'text-ink-900' },
    { label: 'On shift now', value: summary.onShift, cls: 'text-forest-700' },
    { label: 'Signed off', value: summary.completed, cls: 'text-ink-700' },
    { label: 'Auto signed-off', value: summary.auto, cls: 'text-brass-700' },
  ];

  const comments = (l) => (l.comments || '').split(' | ').filter(Boolean);

  return (
    <div className="animate-fade-up space-y-6">
      <Masthead
        eyebrow="Muster roll"
        title="Attendance"
        subtitle="Geofenced, photo-verified arrivals and departures for every shift."
        actions={
          <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!logs?.length}>
            Export CSV
          </Button>
        }
      />

      <Card className="flex flex-col gap-3 p-4 sm:flex-row">
        <Input type="date" icon={CalendarDays} value={date} max={todayValue()} onChange={(e) => e.target.value && setDate(e.target.value)} className="sm:w-56" aria-label="Date" />
        {isSuperAdmin && (
          <Select icon={Building2} value={office} onChange={(e) => setOffice(e.target.value)} className="sm:w-72" aria-label="Filter by office">
            <option value="">All offices</option>
            {offices.map((o) => (
              <option key={o._id} value={o._id}>
                {o.officeName}
              </option>
            ))}
          </Select>
        )}
      </Card>

      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-ink-900/12 bg-paper-50 shadow-card lg:grid-cols-4">
        {chips.map((c, i) => (
          <div key={c.label} className={`p-4 ${i % 2 === 0 ? 'border-r border-ink-900/10' : ''} ${i < 2 ? 'border-b border-ink-900/10 lg:border-b-0' : ''} ${i === 1 ? 'lg:border-r' : ''}`}>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-500">{c.label}</p>
            <p className={`mt-1 font-mono text-3xl font-semibold tabular ${c.cls}`}>{logs ? String(c.value).padStart(2, '0') : '—'}</p>
          </div>
        ))}
      </div>

      <Alert type="error">{error}</Alert>

      {logs === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <EmptyState icon={ClipboardCheck} title="No check-ins on this day" description="Pick another date or office to see attendance records." />
        </Card>
      ) : (
        <>
        <Card className="hidden overflow-hidden md:block">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b-2 border-ink-900/70 bg-paper-200/50 text-[10px] uppercase tracking-[0.18em] text-ink-600">
                <tr>
                  <th className="px-5 py-3 font-bold">Officer</th>
                  {isSuperAdmin && <th className="px-5 py-3 font-bold">Office</th>}
                  <th className="px-5 py-3 font-bold">In</th>
                  <th className="px-5 py-3 font-bold">Out</th>
                  <th className="px-5 py-3 font-bold">Duration</th>
                  <th className="px-5 py-3 font-bold">Distance</th>
                  <th className="px-5 py-3 text-right font-bold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-900/10">
                {logs.map((l) => {
                  const isOpen = expanded === l._id;
                  return (
                    <Fragment key={l._id}>
                      <tr className="transition hover:bg-paper-100">
                        <td className="px-5 py-4">
                          <div className="min-w-0">
                            <p className="truncate font-serif text-[16px] font-semibold text-ink-900">{l.officerId?.name || 'Removed officer'}</p>
                            <p className="truncate text-xs text-ink-500">
                              <span className="font-mono font-semibold text-forest-800">{l.officerId?.employeeId}</span>
                              {l.officerId?.designation && ` · ${l.officerId.designation}`}
                            </p>
                          </div>
                        </td>
                        {isSuperAdmin && <td className="px-5 py-4 text-ink-600">{l.office?.officeName || '—'}</td>}
                        <td className="px-5 py-4 font-mono font-semibold text-ink-900 tabular">{formatTime(l.checkInTime)}</td>
                        <td className="px-5 py-4">
                          {l.actualCheckOut ? (
                            <div className="flex flex-col items-start gap-1">
                              <span className="font-mono font-semibold text-ink-900 tabular">{formatTime(l.actualCheckOut)}</span>
                              {l.autoCheckedOut && (
                                <Stamp tone="brass" animate={false} className="!px-1.5 !py-0 !text-[10px]">
                                  Auto
                                </Stamp>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-forest-700"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-crop-500" />On shift</span>
                          )}
                        </td>
                        <td className="px-5 py-4 font-mono text-ink-700 tabular">{formatDuration(l.checkInTime, l.actualCheckOut || now)}</td>
                        <td className="px-5 py-4 text-ink-600">
                          {l.checkInLocation?.distanceMeters != null ? (
                            <span className="font-mono text-ink-700 tabular">{l.checkInLocation.distanceMeters} m</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button size="sm" variant="ghost" icon={Camera} onClick={() => viewPhoto(l)}>
                              Photo
                            </Button>
                            <button
                              onClick={() => setExpanded(isOpen ? null : l._id)}
                              className="flex h-10 w-10 items-center justify-center rounded-md text-ink-500 transition hover:bg-ink-900/5 hover:text-ink-900"
                              aria-expanded={isOpen}
                              aria-label="Show activity log"
                            >
                              <ChevronDown className={`h-4 w-4 transition ${isOpen ? 'rotate-180' : ''}`} />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-paper-100">
                          <td colSpan={isSuperAdmin ? 7 : 6} className="px-5 py-4">
                            <ol className="relative space-y-3 border-l border-dashed border-ink-900/25 pl-5">
                              {comments(l).length ? (
                                comments(l).map((c, i) => (
                                  <li key={i} className="relative text-sm text-ink-600">
                                    <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-crop-500" />
                                    {c}
                                  </li>
                                ))
                              ) : (
                                <li className="text-sm text-ink-500">No activity notes.</li>
                              )}
                            </ol>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Mobile muster entries */}
        <ol className="divide-y divide-ink-900/10 overflow-hidden rounded-xl border border-ink-900/12 bg-paper-50 shadow-card md:hidden">
          {logs.map((l) => {
            const isOpen = expanded === l._id;
            return (
              <li key={l._id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-serif text-[17px] font-semibold text-ink-900">{l.officerId?.name || 'Removed officer'}</p>
                    <p className="truncate text-xs text-ink-500">
                      <span className="font-mono font-semibold text-forest-800">{l.officerId?.employeeId}</span>
                      {isSuperAdmin && l.office?.officeName && ` · ${l.office.officeName}`}
                    </p>
                  </div>
                  {l.autoCheckedOut && (
                    <Stamp tone="brass" animate={false} className="shrink-0 !px-1.5 !py-0 !text-[10px]">
                      Auto
                    </Stamp>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-4 gap-2 border-y border-dashed border-ink-900/15 py-2 text-center font-mono text-xs">
                  <div>
                    <dt className="text-[9px] uppercase tracking-wider text-ink-400">In</dt>
                    <dd className="font-semibold text-ink-900">{formatTime(l.checkInTime)}</dd>
                  </div>
                  <div>
                    <dt className="text-[9px] uppercase tracking-wider text-ink-400">Out</dt>
                    <dd className={`font-semibold ${l.actualCheckOut ? 'text-ink-900' : 'text-forest-700'}`}>{l.actualCheckOut ? formatTime(l.actualCheckOut) : 'On shift'}</dd>
                  </div>
                  <div>
                    <dt className="text-[9px] uppercase tracking-wider text-ink-400">Hours</dt>
                    <dd className="font-semibold text-ink-900">{formatDuration(l.checkInTime, l.actualCheckOut || now)}</dd>
                  </div>
                  <div>
                    <dt className="text-[9px] uppercase tracking-wider text-ink-400">Dist.</dt>
                    <dd className="font-semibold text-ink-900">{l.checkInLocation?.distanceMeters != null ? `${l.checkInLocation.distanceMeters} m` : '—'}</dd>
                  </div>
                </dl>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="secondary" icon={Camera} onClick={() => viewPhoto(l)} className="h-10 flex-1">
                    Photo
                  </Button>
                  <Button size="sm" variant="ghost" icon={ChevronDown} onClick={() => setExpanded(isOpen ? null : l._id)} className="h-10 flex-1" aria-expanded={isOpen}>
                    {isOpen ? 'Hide log' : 'Activity log'}
                  </Button>
                </div>
                {isOpen && (
                  <ol className="mt-3 space-y-2 border-l border-dashed border-ink-900/25 pl-4">
                    {comments(l).length ? (
                      comments(l).map((c, i) => (
                        <li key={i} className="text-sm text-ink-600">
                          {c}
                        </li>
                      ))
                    ) : (
                      <li className="text-sm text-ink-500">No activity notes.</li>
                    )}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
        </>
      )}

      <Modal open={Boolean(photo)} onClose={() => setPhoto(null)} title="Arrival photograph" description={photo ? `${photo.log.officerId?.name || 'Officer'} · ${formatTime(photo.log.checkInTime)}` : ''}>
        {photo?.loading && (
          <div className="flex justify-center py-16">
            <Spinner className="h-8 w-8" />
          </div>
        )}
        <Alert type="error">{photo?.error}</Alert>
        {photo?.src && (
          <figure className="rounded-md border border-ink-900/15 bg-paper-50 p-3 pb-2 shadow-[0_2px_0_rgba(29,29,25,.08)]">
            <img src={photo.src} alt={`Check-in selfie of ${photo.log.officerId?.name || 'officer'}`} className="w-full rounded-sm border border-ink-900/10" />
            <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-500">
              <span>Exhibit · {photo.log.officerId?.employeeId || 'Officer'}</span>
              <span>
                {formatTime(photo.log.checkInTime)}
                {photo.log.checkInLocation?.distanceMeters != null && ` · ${photo.log.checkInLocation.distanceMeters} m from office`}
              </span>
            </figcaption>
          </figure>
        )}
      </Modal>
    </div>
  );
};

export default AttendancePage;
