import { useState } from 'react';
import { CheckCircle2, Clock, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatPaise, sumBy } from '../lib/money';
import { fmtTime, useNow } from '../lib/time';
import { MAX_PER_MEAL } from '../data/seed';
import { isExpired } from '../lib/actions';
import { navigate } from '../lib/router';
import type { Order } from '../lib/types';
import { EmptyState, MealImage, Modal, PageHeader, QtyStepper, SafetyNotice, Spinner, useNotify } from '../components/ui';
import { OrderSummary } from './Orders';

export default function Cart() {
  const { state, actions } = useStore();
  const notify = useNotify();
  const now = useNow();
  const [ack, setAck] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);

  const rows = state.cart.flatMap((l) => {
    const meal = state.meals.find((m) => m.id === l.mealId);
    return meal ? [{ l, meal }] : [];
  });
  const total = sumBy(rows, (r) => r.meal.pricePaise * r.l.qty);
  const original = sumBy(rows, (r) => r.meal.originalPaise * r.l.qty);
  const savings = original - total;
  const hasExpired = rows.some((r) => isExpired(r.meal, now));

  const place = () => {
    setError('');
    if (!ack) { setError('Please confirm you have read the pickup-time and food-safety notice.'); return; }
    setBusy(true);
    setTimeout(() => {
      const r = actions.checkout(ack);
      setBusy(false);
      if (r.ok && r.data) { setDone(r.data); setAck(false); notify(r); }
      else { setError(r.message); notify(r); }
    }, 900);
  };

  return (
    <>
      <PageHeader title="Your Cart" subtitle="Demo checkout – no real payment is taken." />
      {rows.length === 0 && !done ? (
        <EmptyState emoji="🛒" title="Your cart is empty" text="Browse surplus meals and add something tasty." action={<button className="btn-primary" onClick={() => navigate('/meals')}><ShoppingBag className="h-4 w-4" /> Browse meals</button>} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {rows.map(({ l, meal }) => {
              const exp = isExpired(meal, now);
              return (
                <div key={meal.id} className="card flex gap-3 p-3">
                  <MealImage src={meal.image} emoji={meal.emoji} alt={meal.name} className="h-20 w-20 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-semibold">{meal.name}</h3>
                        <p className="text-xs text-stone-500">{meal.vendor}</p>
                      </div>
                      <button className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600" onClick={() => notify(actions.removeFromCart(meal.id))} aria-label={`Remove ${meal.name}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-stone-500"><Clock className="h-3 w-3" />{exp ? <span className="font-semibold text-red-600">Pickup window closed – remove this item</span> : <>Pickup by {fmtTime(meal.pickupBy)}{l.slotLabel ? ` · slot ${l.slotLabel}` : ''}</>}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <QtyStepper value={l.qty} min={0} max={Math.min(MAX_PER_MEAL, meal.qty)} size="sm" onChange={(v) => { const r = actions.setCartQty(meal.id, v); if (!r.ok) notify(r); }} />
                      <div className="text-right">
                        <div className="font-bold tabular-nums">{formatPaise(meal.pricePaise * l.qty)}</div>
                        <div className="text-xs text-stone-400 line-through tabular-nums">{formatPaise(meal.originalPaise * l.qty)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            <button className="text-sm font-medium text-stone-500 underline" onClick={() => notify(actions.clearCart())}>Clear cart</button>
          </div>

          <aside className="card h-fit space-y-3 p-4 lg:sticky lg:top-20">
            <h2 className="font-display text-lg font-bold">Order summary</h2>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-stone-500">Original price</dt><dd className="tabular-nums line-through text-stone-400">{formatPaise(original)}</dd></div>
              <div className="flex justify-between"><dt className="text-leaf-700">You save</dt><dd className="font-semibold tabular-nums text-leaf-700">-{formatPaise(savings)}</dd></div>
              <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total (demo)</dt><dd className="tabular-nums">{formatPaise(total)}</dd></div>
            </dl>
            <SafetyNotice compact />
            <label className="flex items-start gap-2 text-xs text-stone-600">
              <input type="checkbox" checked={ack} onChange={(e) => { setAck(e.target.checked); setError(''); }} className="mt-0.5 accent-brand-500" />
              I understand quantities are limited, I must collect within the pickup window, and food should be eaten within the stated time.
            </label>
            <p className="rounded-lg bg-stone-50 p-2 text-xs text-stone-500">💳 Simulated payment – <b>do not enter card or personal details</b>. Pay at pickup in this demo.</p>
            {error && <p className="rounded-lg bg-red-50 p-2 text-xs font-medium text-red-700" role="alert">{error}</p>}
            <button className="btn-primary w-full py-3" disabled={busy || hasExpired} onClick={place}>
              {busy ? <><Spinner /> Placing order…</> : <>Place demo order · {formatPaise(total)}</>}
            </button>
          </aside>
        </div>
      )}

      <Modal open={!!done} onClose={() => setDone(null)} title="Order confirmed 🎉">
        {done && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl bg-leaf-50 p-3 text-sm font-semibold text-leaf-700"><CheckCircle2 className="h-5 w-5" /> Your demo order is placed. Show the code at pickup.</div>
            <OrderSummary order={done} />
            <SafetyNotice compact />
            <div className="flex gap-2">
              <button className="btn-secondary flex-1" onClick={() => { setDone(null); navigate('/orders'); }}>View orders</button>
              <button className="btn-primary flex-1" onClick={() => { setDone(null); navigate('/meals'); }}>Keep browsing</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
