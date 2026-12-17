import { Clock, Receipt } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatPaise } from '../lib/money';
import { fmtDateTime, fmtTime } from '../lib/time';
import type { Order, OrderType } from '../lib/types';
import { navigate } from '../lib/router';
import { Badge, EmptyState, PageHeader } from '../components/ui';

export const typeLabel: Record<OrderType, { label: string; tone: 'green' | 'orange' | 'purple' | 'blue' }> = {
  surplus: { label: 'Surplus', tone: 'orange' },
  sponsored: { label: 'Sponsored', tone: 'green' },
  token: { label: 'Community token', tone: 'purple' },
  group: { label: 'Group', tone: 'blue' },
};

export function OrderSummary({ order }: { order: Order }) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 p-4">
      <div className="flex items-center justify-between">
        <Badge tone={typeLabel[order.type].tone}>{typeLabel[order.type].label}</Badge>
        <span className="text-xs text-stone-400">{fmtDateTime(order.createdAt)}</span>
      </div>
      <div className="my-3 text-center">
        <div className="text-xs font-medium text-stone-500">Pickup code</div>
        <div className="font-display text-3xl font-extrabold tracking-widest text-brand-600">{order.code}</div>
      </div>
      <ul className="space-y-1 text-sm">
        {order.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-3"><span>{l.qty}× {l.name}{l.slotLabel ? <span className="text-xs text-stone-400"> · {l.slotLabel}</span> : null}</span><span className="tabular-nums">{formatPaise(l.pricePaise * l.qty)}</span></li>
        ))}
      </ul>
      <div className="mt-2 flex justify-between border-t pt-2 text-sm font-bold"><span>Total</span><span className="tabular-nums">{formatPaise(order.totalPaise)}</span></div>
      {order.savingsPaise > 0 && <p className="mt-1 text-xs font-semibold text-leaf-700">You saved {formatPaise(order.savingsPaise)}</p>}
      <p className="mt-2 flex items-center gap-1 text-xs text-stone-600"><Clock className="h-3 w-3" /> {order.readyAt > Date.now() ? `Ready from ${fmtTime(order.readyAt)} · ` : ''}Collect by <b>{fmtTime(order.pickupBy)}</b></p>
      {order.note && <p className="mt-1 text-xs text-stone-500">{order.note}</p>}
    </div>
  );
}

export function OrderRow({ order }: { order: Order }) {
  return (
    <div className="card flex items-center gap-3 p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Receipt className="h-5 w-5" /></div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{order.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}</p>
        <p className="text-xs text-stone-400">{fmtDateTime(order.createdAt)} · {order.code}</p>
      </div>
      <div className="text-right">
        <Badge tone={typeLabel[order.type].tone}>{typeLabel[order.type].label}</Badge>
        <p className="mt-1 text-sm font-bold tabular-nums">{order.totalPaise === 0 ? 'Free' : formatPaise(order.totalPaise)}</p>
      </div>
    </div>
  );
}

export default function Orders() {
  const { state } = useStore();
  return (
    <>
      <PageHeader title="My Orders" subtitle="Demo orders placed on this device." />
      {state.orders.length === 0 ? (
        <EmptyState emoji="🧾" title="No orders yet" text="Orders you place will show up here." action={<button className="btn-primary" onClick={() => navigate('/meals')}>Find a meal</button>} />
      ) : (
        <div className="space-y-4">
          {state.orders.map((o) => <OrderSummary key={o.id} order={o} />)}
        </div>
      )}
    </>
  );
}
