import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-brand-gradient text-white shadow-glow hover:brightness-110 hover:shadow-[0_0_0_1px_rgba(129,140,248,.4),0_14px_44px_-10px_rgba(99,102,241,.75)]',
  secondary: 'border border-white/10 bg-white/[0.04] text-slate-100 hover:border-white/20 hover:bg-white/[0.08]',
  ghost: 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
  danger: 'border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:border-rose-400/50 hover:bg-rose-500/20',
  success: 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-glow-teal hover:brightness-110',
  solidDanger: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-[0_10px_40px_-10px_rgba(244,63,94,.6)] hover:brightness-110',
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
