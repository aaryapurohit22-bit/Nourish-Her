import { type ButtonHTMLAttributes, type ReactNode, useEffect, useRef } from 'react';
import { Link } from 'wouter';
import { AlertCircle, Leaf, type LucideIcon } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function BotanicalSprig({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 180"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M60 172C58 124 62 72 64 12"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M60 140C40 132 28 118 22 100C40 102 52 114 60 140Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M61 118C82 110 95 96 100 78C82 80 69 92 61 118Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M62 86C42 78 30 64 26 48C44 50 55 62 62 86Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M63 62C80 54 90 42 94 26C78 28 68 40 63 62Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path
        d="M64 12C54 22 50 32 52 44C62 36 66 24 64 12Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ dark = false, to = '/' }: { dark?: boolean; to?: string }) {
  const { t } = useI18n();
  return (
    <Link href={to} className="group flex items-center gap-3 focus-visible:rounded-lg">
      <span
        className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
          dark
            ? 'bg-[#A7B3A0] text-[#26352B]'
            : 'bg-[#35483B] text-[#FAF8F1]'
        }`}
      >
        <Leaf size={18} strokeWidth={1.9} />
      </span>
      <span
        className={`font-display text-[21px] font-medium tracking-[-0.025em] ${
          dark ? 'text-[#FAF8F1]' : 'text-[#35483B]'
        }`}
      >
        {t('app.name')}
      </span>
    </Link>
  );
}

type ButtonVariant = 'primary' | 'sage' | 'quiet' | 'outline' | 'beige' | 'danger';

export function SageButton({
  children,
  className = '',
  variant = 'primary',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const styles: Record<ButtonVariant, string> = {
    primary: 'bg-[#35483B] text-[#FAF8F1] hover:bg-[#26352B] shadow-sm',
    sage: 'bg-[#A7B3A0] text-[#26352B] hover:bg-[#95A38D]',
    quiet: 'bg-[#E8EBDD] text-[#35483B] hover:bg-[#DCE1CE]',
    outline: 'border border-[#CFD6C7] bg-[#FFFFFF] text-[#35483B] hover:border-[#35483B] hover:bg-[#FAF8F1]',
    beige: 'bg-[#D5C9B8] text-[#35483B] hover:bg-[#C8B9A4]',
    danger: 'bg-[#9c4a3e] text-[#FAF8F1] hover:bg-[#823b31]',
  };
  return (
    <button
      type={type}
      {...props}
      className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#667867]">
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-[30px] leading-[1.12] tracking-[-0.03em] text-[#35483B] md:text-[36px]">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 text-sm leading-6 text-[#5E6E61]">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  detail,
  tone = 'white',
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  tone?: 'white' | 'soft' | 'sage' | 'beige' | 'forest';
  icon: LucideIcon;
}) {
  const tones = {
    white: 'bg-[#FFFFFF] border-[#DFE4D8] text-[#35483B]',
    soft: 'bg-[#E8EBDD] border-[#D5DCCB] text-[#35483B]',
    sage: 'bg-[#A7B3A0]/35 border-[#A7B3A0]/50 text-[#26352B]',
    beige: 'bg-[#F1EBE1] border-[#D5C9B8] text-[#35483B]',
    forest: 'bg-[#35483B] border-[#35483B] text-[#FAF8F1]',
  };
  const muted = tone === 'forest' ? 'text-[#C8D3C4]' : 'text-[#5E6E61]';
  const iconBg =
    tone === 'forest'
      ? 'bg-[#465C4D] text-[#E8EBDD]'
      : tone === 'beige'
        ? 'bg-[#D5C9B8]/60 text-[#35483B]'
        : 'bg-[#E8EBDD] text-[#35483B]';

  return (
    <div className={`rounded-2xl border p-5 shadow-sage-card ${tones[tone]}`}>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-[11px] font-bold uppercase tracking-[0.13em] ${muted}`}>
          {label}
        </p>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${iconBg}`}>
          <Icon size={17} strokeWidth={1.9} />
        </span>
      </div>
      <p className="mt-4 font-display text-3xl tracking-[-0.03em] md:text-[34px]">{value}</p>
      <p className={`mt-1 text-xs ${muted}`}>{detail}</p>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Leaf,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CFD6C7] bg-[#FAF8F1] px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#E8EBDD] text-[#35483B]">
        <Icon size={20} strokeWidth={1.8} />
      </span>
      <p className="mt-4 text-sm font-semibold text-[#35483B]">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-xs leading-5 text-[#5E6E61]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-[#DFB9B3] bg-[#FBF1EF] px-4 py-3 text-sm text-[#823b31]"
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function EducationalNotice({ text }: { text?: string }) {
  const { t } = useI18n();
  return (
    <p className="mt-7 rounded-xl border border-[#DCE2D4] bg-[#F4F5ED] px-4 py-3 text-xs leading-5 text-[#5E6E61]">
      {text || t('common.educationalNote')}
    </p>
  );
}

export function ModalDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(92vw,540px)] rounded-2xl border border-[#D9DFD1] bg-[#FAF8F1] p-0 text-[#35483B] shadow-sage-soft"
    >
      {open && (
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#E3E7DC] pb-4">
            <h1 id="modal-title" className="font-display text-2xl tracking-[-0.02em] text-[#35483B]">
              {title}
            </h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-[#5E6E61] hover:bg-[#E8EBDD]"
            >
              ✕
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function StatusPill({
  children,
  tone = 'soft',
}: {
  children: ReactNode;
  tone?: 'soft' | 'sage' | 'beige' | 'forest' | 'warn';
}) {
  const map = {
    soft: 'bg-[#E8EBDD] text-[#35483B]',
    sage: 'bg-[#A7B3A0]/35 text-[#26352B]',
    beige: 'bg-[#F1EBE1] text-[#5C4E3C] border border-[#D5C9B8]',
    forest: 'bg-[#35483B] text-[#FAF8F1]',
    warn: 'bg-[#FBF1EF] text-[#823b31] border border-[#DFB9B3]',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${map[tone]}`}>
      {children}
    </span>
  );
}
