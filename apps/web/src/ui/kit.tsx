import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink hover:brightness-110',
  secondary: 'bg-surface-2 text-text border border-line hover:border-muted',
  danger: 'bg-danger/15 text-danger border border-danger/40 hover:bg-danger/25',
  ghost: 'text-muted hover:text-text hover:bg-surface-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'lg' }) {
  const sz = size === 'lg' ? 'min-h-14 px-6 text-lg' : 'min-h-11 px-4';
  return (
    <button
      {...p}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition disabled:opacity-40 disabled:pointer-events-none ${sz} ${variants[variant]} ${className}`}
    />
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[var(--radius-card)] border border-line bg-surface p-5 ${className}`}>{children}</div>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm text-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  'min-h-11 rounded-xl border border-line bg-surface-2 px-3 text-text placeholder:text-muted/60 focus:border-accent focus:outline-none';

export type Tone = 'ok' | 'warn' | 'danger' | 'info' | 'muted';
const tones: Record<Tone, string> = {
  ok: 'bg-ok/15 text-ok',
  warn: 'bg-warn/15 text-warn',
  danger: 'bg-danger/15 text-danger',
  info: 'bg-info/15 text-info',
  muted: 'bg-surface-2 text-muted',
};
export function Badge({ tone = 'muted', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Dot({ tone }: { tone: Tone }) {
  const c = { ok: 'bg-ok', warn: 'bg-warn', danger: 'bg-danger', info: 'bg-info', muted: 'bg-muted' }[tone];
  return <span className={`inline-block size-2 rounded-full ${c}`} aria-hidden />;
}

export function Screen({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`min-h-full px-4 py-6 sm:px-8 ${className}`}>{children}</div>;
}
