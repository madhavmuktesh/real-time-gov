import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-brand-600 text-white shadow-glow hover:bg-brand-700',
  secondary: 'border border-slate-300 bg-white text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'border border-rose-200 bg-rose-50 text-rose-700 hover:border-rose-300 hover:bg-rose-100',
  success: 'bg-emerald-600 text-white shadow-glow-teal hover:bg-emerald-700',
  solidDanger: 'bg-rose-600 text-white shadow-[0_8px_24px_-8px_rgba(225,29,72,.5)] hover:bg-rose-700',
};

const SIZES = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-sm',
  md: 'h-11 gap-2 rounded-xl px-5 text-[15px]',
  lg: 'h-14 gap-2.5 rounded-2xl px-7 text-base',
  icon: 'h-10 w-10 rounded-xl',
};

// eslint-disable-next-line react-refresh/only-export-components
export const buttonClass = ({ variant = 'primary', size = 'md', block = false, className = '' } = {}) =>
  [
    'relative inline-flex select-none items-center justify-center font-semibold transition-all duration-200 active:scale-[.98] disabled:pointer-events-none disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    block && 'w-full',
    className,
  ]
    .filter(Boolean)
    .join(' ');

const Button = ({ variant, size, block, loading = false, icon: Icon, iconRight: IconRight, to, href, className, children, disabled, type = 'button', ...props }) => {
  const cls = buttonClass({ variant, size, block, className });
  const content = (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : Icon && <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />}
      {children}
      {IconRight && !loading && <IconRight className="h-[18px] w-[18px] shrink-0" aria-hidden />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={cls} {...props}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer" {...props}>
        {content}
      </a>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {content}
    </button>
  );
};

export default Button;
