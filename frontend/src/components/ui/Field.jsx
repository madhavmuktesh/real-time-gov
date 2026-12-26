import { useId, useState } from 'react';
import { Eye, EyeOff, ChevronDown } from 'lucide-react';
import { passwordStrength } from '../../lib/format';

const Wrapper = ({ id, label, hint, error, required, children, className = '' }) => (
  <div className={className}>
    {label && (
      <label htmlFor={id} className="label">
        {label}
        {required && <span className="ml-0.5 text-rose-400">*</span>}
      </label>
    )}
    {children}
    {error ? (
      <p id={`${id}-msg`} className="mt-1.5 text-xs font-medium text-rose-400">
        {error}
      </p>
    ) : (
      hint && (
        <p id={`${id}-msg`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )
    )}
  </div>
);

const fieldCls = (icon, error, extra = '') =>
  ['field', icon && 'pl-11', error && 'border-rose-400/50 focus:border-rose-400/70 focus:ring-rose-500/15', extra].filter(Boolean).join(' ');

export const Input = ({ label, hint, error, icon: Icon, className, inputClassName, required, ...props }) => {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" aria-hidden />}
        <input
          id={id}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          className={fieldCls(Icon, error, inputClassName)}
          {...props}
        />
      </div>
    </Wrapper>
  );
};

export const Textarea = ({ label, hint, error, className, required, rows = 3, ...props }) => {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea id={id} rows={rows} required={required} aria-invalid={Boolean(error) || undefined} className={fieldCls(null, error, 'resize-none')} {...props} />
    </Wrapper>
  );
};

export const Select = ({ label, hint, error, icon: Icon, className, required, children, ...props }) => {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" aria-hidden />}
        <select id={id} required={required} className={fieldCls(Icon, error, 'cursor-pointer appearance-none pr-10 [&>option]:bg-ink-900')} {...props}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
      </div>
    </Wrapper>
  );
};

const STRENGTH_COLORS = ['bg-rose-500', 'bg-orange-500', 'bg-amber-400', 'bg-emerald-400', 'bg-teal-300'];

export const PasswordInput = ({ label = 'Password', showStrength = false, icon: Icon, value, hint, error, className, required, autoComplete = 'current-password', placeholder = '••••••••', ...rest }) => {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const strength = passwordStrength(value);

  return (
    <Wrapper id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" aria-hidden />}
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          required={required}
          autoComplete={autoComplete}
          placeholder={placeholder}
          maxLength={128}
          aria-invalid={Boolean(error) || undefined}
          className={fieldCls(Icon, error, 'pr-12')}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      </div>
      {showStrength && value && (
        <div className="mt-2.5" aria-live="polite">
          <div className="flex gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div className={`h-full rounded-full transition-all duration-500 ${i < strength.score ? `w-full ${STRENGTH_COLORS[strength.score]}` : 'w-0'}`} />
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            <span className="font-semibold text-slate-300">{strength.label}</span>
            {!strength.meetsPolicy && ' · use 8+ characters with letters and numbers'}
          </p>
        </div>
      )}
    </Wrapper>
  );
};
