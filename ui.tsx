import { motion } from 'framer-motion';
import { ReactNode } from 'react';

export function Card({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl bg-white border border-slate-200 shadow-card ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function SectionTitle({ title, subtitle, icon }: { title: string; subtitle?: string; icon?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      {icon && <div className="mt-0.5 grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</div>}
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
        {subtitle && <p className="text-sm text-muted mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className = '',
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'outline';
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm hover:shadow-glow',
    ghost: 'text-slate-600 hover:bg-slate-100',
    outline: 'border border-slate-300 text-ink hover:bg-slate-50',
    danger: 'bg-danger text-white hover:bg-red-700',
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'brand' | 'warning' }) {
  const tones = {
    neutral: 'bg-slate-100 text-slate-600',
    success: 'bg-green-50 text-success border border-green-200',
    brand: 'bg-brand-50 text-brand-700 border border-brand-200',
    warning: 'bg-amber-50 text-warning border border-amber-200',
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function StatCard({ label, value, hint, icon, delay = 0 }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode; delay?: number }) {
  return (
    <Card delay={delay} className="p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">{label}</span>
        {icon && <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-50 text-brand-600">{icon}</div>}
      </div>
      <div className="mt-2 text-3xl font-bold tracking-tight text-ink tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </Card>
  );
}
