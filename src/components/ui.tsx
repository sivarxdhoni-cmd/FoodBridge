import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Minus, Plus, ShieldCheck, X } from 'lucide-react';
import type { Result } from '../lib/types';

// ---------- toasts ----------
interface ToastItem { id: number; ok: boolean; text: string }
const ToastCtx = createContext<(r: Result<unknown> | { ok: boolean; message: string }) => void>(() => {});
export const useNotify = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const notify = useCallback((r: { ok: boolean; message: string }) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, ok: r.ok, text: r.message }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), r.ok ? 3500 : 5500);
  }, []);
  return (
    <ToastCtx.Provider value={notify}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`pop pointer-events-auto flex max-w-md items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.ok ? 'bg-leaf-600' : 'bg-red-600'}`}>
            {t.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- images ----------
export function MealImage({ src, emoji, alt, className = '' }: { src: string; emoji: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-brand-100 via-amber-50 to-brand-200 text-5xl ${className}`} role="img" aria-label={alt}>
        {emoji}
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`bg-gradient-to-br from-brand-100 to-amber-100 object-cover ${className}`} />;
}

// ---------- layout bits ----------
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-bold text-stone-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-stone-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="text-5xl">{emoji}</div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {text && <p className="max-w-sm text-sm text-stone-500">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-stone-200 ${className}`} />;
}

export function CardSkeletonGrid({ n = 6 }: { n?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading meals">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="card overflow-hidden">
          <Skeleton className="h-40 rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-8 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Simulated network delay, once per mount. */
export function useFakeLoad(ms = 600): boolean {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="pop max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <button className="rounded-full p-1.5 hover:bg-stone-100" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function QtyStepper({ value, onChange, min = 0, max = 99, size = 'md' }: { value: number; onChange: (v: number) => void; min?: number; max?: number; size?: 'sm' | 'md' }) {
  const b = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  return (
    <div className="inline-flex items-center gap-2">
      <button className={`${b} flex items-center justify-center rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-40`} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button>
      <span className="w-6 text-center text-sm font-bold tabular-nums" aria-live="polite">{value}</span>
      <button className={`${b} flex items-center justify-center rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-40`} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity"><Plus className="h-4 w-4" /></button>
    </div>
  );
}

export function Badge({ children, tone = 'stone' }: { children: ReactNode; tone?: 'stone' | 'green' | 'orange' | 'red' | 'blue' | 'purple' }) {
  const t = {
    stone: 'bg-stone-100 text-stone-600',
    green: 'bg-leaf-100 text-leaf-700',
    orange: 'bg-brand-100 text-brand-700',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-sky-100 text-sky-700',
    purple: 'bg-violet-100 text-violet-700',
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${t}`}>{children}</span>;
}

export function StatCard({ icon, label, value, hint, tone = 'orange' }: { icon: ReactNode; label: string; value: ReactNode; hint?: string; tone?: 'orange' | 'green' | 'blue' | 'purple' }) {
  const bg = { orange: 'bg-brand-100 text-brand-600', green: 'bg-leaf-100 text-leaf-600', blue: 'bg-sky-100 text-sky-600', purple: 'bg-violet-100 text-violet-600' }[tone];
  return (
    <div className="card p-4">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${bg}`}>{icon}</div>
      <div className="font-display text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-sm font-medium text-stone-600">{label}</div>
      {hint && <div className="mt-0.5 text-xs text-stone-400">{hint}</div>}
    </div>
  );
}

export function SafetyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:text-sm">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div>
        <p className="font-semibold">Availability, pickup time &amp; food safety</p>
        <p className="mt-0.5 leading-relaxed">
          Surplus means <b>freshly prepared food that went unsold</b> and is still within safe holding limits – never old or previously served leftovers.
          Each meal shows its preparation time, pickup deadline and consume-by guidance. Listings disappear automatically when the pickup window closes, and quantities are first-come, first-served.
          {!compact && ' Please collect on time, keep hot food hot and chilled food cold, and do not eat anything that looks or smells off.'}
        </p>
      </div>
    </div>
  );
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-stone-600">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-stone-400">{hint}</span>}
      {error && <span className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600"><AlertCircle className="h-3 w-3" />{error}</span>}
    </label>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white ${className}`} aria-hidden />;
}
