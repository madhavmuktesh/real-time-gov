import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

// Classic, solid buttons with a pressed bottom edge — like an enamel key.
const VARIANTS = {
  primary: 'bg-forest-700 text-paper-50 shadow-[0_2px_0_0_#0b1d12] hover:bg-forest-800 active:translate-y-[1px] active:shadow-[0_1px_0_0_#0b1d12]',
  secondary:
    'border border-ink-900/20 bg-paper-50 text-ink-900 shadow-[0_2px_0_0_rgba(29,29,25,.12)] hover:border-ink-900/35 hover:bg-white active:translate-y-[1px] active:shadow-none',
  ghost: 'text-ink-700 hover:bg-ink-900/5 hover:text-ink-900',
  danger: 'border border-vermilion-200 bg-vermilion-50 text-vermilion-700 hover:border-vermilion-300 hover:bg-vermilion-100',
  success: 'bg-crop-600 text-paper-50 shadow-[0_2px_0_0_#334318] hover:bg-crop-700 active:translate-y-[1px] active:shadow-[0_1px_0_0_#334318]',
  solidDanger: 'bg-vermilion-600 text-paper-50 shadow-[0_2px_0_0_#592623] hover:bg-vermilion-700 active:translate-y-[1px]',
};

const SIZES = {
  sm: 'h-9 gap-1.5 rounded-md px-3 text-sm',
  md: 'h-11 gap-2 rounded-lg px-5 text-[15px]',
  lg: 'h-14 gap-2.5 rounded-lg px-7 text-base',
  icon: 'h-10 w-10 rounded-lg',
};

// eslint-disable-next-line react-refresh/only-export-components
export const buttonClass = ({ variant = 'primary', size = 'md', block = false, className = '' } = {}) =>
  [
    'relative inline-flex select-none items-center justify-center font-semibold tracking-[0.01em] transition-all duration-150 disabled:pointer-events-none disabled:opacity-50',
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
