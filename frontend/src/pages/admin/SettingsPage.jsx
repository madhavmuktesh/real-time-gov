import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { UserCog, KeyRound, ShieldCheck } from 'lucide-react';
import api from '../../services/api';
import { Skeleton } from '../../components/ui/Feedback';
import ChangePasswordForm from '../../components/shared/ChangePasswordForm';
import { Masthead, LedgerCard, Plaque } from './Ledger';

const POSTURE = [
  { title: 'Rate-limited sign-in', text: 'Ten failed attempts per fifteen minutes from one address, after which the door is closed.' },
  { title: 'Eight-hour sessions', text: 'Administrative sessions lapse after eight hours and are re-verified on every request.' },
  { title: 'Sealed passwords', text: 'Passwords are salted and hashed with bcrypt (cost 12). No one, including staff, can read them.' },
  { title: 'Scoped authority', text: 'Office administrators may only view and amend the records of their own office.' },
];

const Row = ({ label, children }) => (
  <div className="flex flex-col gap-0.5 border-b border-dashed border-ink-900/15 py-3 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
    <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-500">{label}</dt>
    <dd className="min-w-0 break-words font-serif text-[16px] text-ink-900 sm:text-right">{children}</dd>
  </div>
);

const SettingsPage = () => {
  const { user, isSuperAdmin } = useOutletContext();
  const [me, setMe] = useState(null);

  useEffect(() => {
    api
      .get('/admin/me')
      .then(({ data }) => setMe(data.user))
      .catch(() => setMe(user));
  }, [user]);

  return (
    <div className="animate-fade-up space-y-8">
      <Masthead eyebrow="Particulars & security" title="Settings" subtitle="Your entry in the register, and how your access is protected." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <LedgerCard title="Register entry" icon={UserCog}>
          {!me ? (
            <Skeleton className="h-40" />
          ) : (
            <>
              <div className="border-b-[3px] border-double border-ink-900/20 pb-4">
                <p className="serif-title text-2xl">{me.name}</p>
                <Plaque className="mt-2">{isSuperAdmin ? 'Super Administrator' : 'Office Administrator'}</Plaque>
              </div>
              <dl>
                <Row label="Email">{me.email || '—'}</Row>
                <Row label="Jurisdiction">{isSuperAdmin ? 'All offices' : 'Single office'}</Row>
                {!isSuperAdmin && <Row label="Office">{me.officeName || '—'}</Row>}
              </dl>
            </>
          )}
        </LedgerCard>

        <LedgerCard title="Change password" icon={KeyRound}>
          <ChangePasswordForm endpoint="/admin/password" />
        </LedgerCard>
      </div>

      {/* Printed notice */}
      <section className="rounded-xl border border-ink-900/15 bg-paper-50 p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-3 border-b-[3px] border-double border-ink-900/25 pb-4">
          <ShieldCheck className="h-5 w-5 text-forest-700" />
          <div>
            <p className="eyebrow">Public notice</p>
            <h2 className="serif-title text-2xl">Security posture</h2>
          </div>
        </div>
        <ol className="mt-5 grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
          {POSTURE.map(({ title, text }, i) => (
            <li key={title} className="flex gap-4">
              <span className="font-serif text-2xl font-semibold leading-none text-crop-700">{['i', 'ii', 'iii', 'iv'][i]}.</span>
              <div>
                <p className="font-serif text-[17px] font-semibold text-ink-900">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-600">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};

export default SettingsPage;
