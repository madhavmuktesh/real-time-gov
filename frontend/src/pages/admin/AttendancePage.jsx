import { Fragment, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ClipboardCheck, Download, Camera, ChevronDown, Building2, CalendarDays, MapPin, Bot } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatTime, formatDuration } from '../../lib/format';
import { Card, Alert, Avatar, Badge, Skeleton, EmptyState, Spinner } from '../../components/ui/Feedback';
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
    { label: 'Check-ins', value: summary.total, cls: 'text-slate-900' },
    { label: 'On shift now', value: summary.onShift, cls: 'text-emerald-700' },
    { label: 'Completed', value: summary.completed, cls: 'text-brand-700' },
    { label: 'Auto checked-out', value: summary.auto, cls: 'text-amber-700' },
  ];

  const comments = (l) => (l.comments || '').split(' | ').filter(Boolean);

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Attendance</h1>
          <p className="mt-1.5 text-slate-500">Geofenced, photo-verified check-ins for every shift.</p>
        </div>
        <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!logs?.length}>
          Export CSV
        </Button>
      </div>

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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {chips.map((c) => (
          <Card key={c.label} className="p-4">
            <p className="text-xs font-medium text-slate-500">{c.label}</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums ${c.cls}`}>{logs ? c.value : '—'}</p>
          </Card>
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
        <Card className="overflow-hidden">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Officer</th>
                  {isSuperAdmin && <th className="px-5 py-3.5 font-semibold">Office</th>}
                  <th className="px-5 py-3.5 font-semibold">In</th>
                  <th className="px-5 py-3.5 font-semibold">Out</th>
                  <th className="px-5 py-3.5 font-semibold">Duration</th>
                  <th className="px-5 py-3.5 font-semibold">Distance</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => {
                  const isOpen = expanded === l._id;
                  return (
                    <Fragment key={l._id}>
                      <tr className="transition hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={l.officerId?.name || '?'} size="h-10 w-10 text-xs" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{l.officerId?.name || 'Removed officer'}</p>
                              <p className="truncate text-xs text-slate-500">
                                <span className="font-mono">{l.officerId?.employeeId}</span>
                                {l.officerId?.designation && ` · ${l.officerId.designation}`}
                              </p>
                            </div>
                          </div>
                        </td>
                        {isSuperAdmin && <td className="px-5 py-4 text-slate-600">{l.office?.officeName || '—'}</td>}
                        <td className="px-5 py-4 font-semibold text-slate-800 tabular-nums">{formatTime(l.checkInTime)}</td>
                        <td className="px-5 py-4">
                          {l.actualCheckOut ? (
                            <div className="flex flex-col items-start gap-1">
                              <span className="font-semibold text-slate-800 tabular-nums">{formatTime(l.actualCheckOut)}</span>
                              {l.autoCheckedOut && (
                                <Badge tone="amber">
                                  <Bot className="h-3 w-3" /> Auto
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <Badge tone="emerald">On shift</Badge>
                          )}
                        </td>
                        <td className="px-5 py-4 text-slate-600 tabular-nums">{formatDuration(l.checkInTime, l.actualCheckOut || now)}</td>
                        <td className="px-5 py-4 text-slate-600">
                          {l.checkInLocation?.distanceMeters != null ? (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-slate-500" />
                              {l.checkInLocation.distanceMeters} m
                            </span>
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
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                              aria-expanded={isOpen}
                              aria-label="Show activity log"
                            >
                              <ChevronDown className={`h-4 w-4 transition ${isOpen ? 'rotate-180' : ''}`} />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-slate-50">
                          <td colSpan={isSuperAdmin ? 7 : 6} className="px-5 py-4">
                            <ol className="relative space-y-3 border-l border-slate-200 pl-5">
                              {comments(l).length ? (
                                comments(l).map((c, i) => (
                                  <li key={i} className="relative text-sm text-slate-600">
                                    <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-brand-400" />
                                    {c}
                                  </li>
                                ))
                              ) : (
                                <li className="text-sm text-slate-500">No activity notes.</li>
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
      )}

      <Modal open={Boolean(photo)} onClose={() => setPhoto(null)} title="Check-in photo" description={photo ? `${photo.log.officerId?.name || 'Officer'} · ${formatTime(photo.log.checkInTime)}` : ''}>
        {photo?.loading && (
          <div className="flex justify-center py-16">
            <Spinner className="h-8 w-8" />
          </div>
        )}
        <Alert type="error">{photo?.error}</Alert>
        {photo?.src && <img src={photo.src} alt={`Check-in selfie of ${photo.log.officerId?.name || 'officer'}`} className="w-full rounded-2xl border border-slate-200" />}
      </Modal>
    </div>
  );
};

export default AttendancePage;
