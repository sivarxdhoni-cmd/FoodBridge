import { useMemo, useState } from 'react';
import { Award, BadgeCheck, TrendingDown, Wallet } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatPaise, parseRupeesToPaise, sumBy } from '../lib/money';
import { baskets, catalog, type Basket } from '../data/seed';
import { Badge, Field, PageHeader, QtyStepper, useNotify } from '../components/ui';

const subtotal = (b: Basket) => sumBy(b.items, (i) => i.pricePaise * i.qty);
const totalOf = (b: Basket) => subtotal(b) + b.feesPaise;
const itemCount = (b: Basket) => sumBy(b.items, (i) => i.qty);

export default function CostLens() {
  const { state, actions } = useStore();
  const notify = useNotify();
  const [text, setText] = useState(String(state.budgetPaise / 100));
  const [err, setErr] = useState('');
  const [mine, setMine] = useState<Record<string, number>>({});
  const [fees, setFees] = useState(false);
  const budget = state.budgetPaise;

  const apply = (e?: React.FormEvent) => {
    e?.preventDefault();
    const r = actions.setBudget(parseRupeesToPaise(text));
    setErr(r.ok ? '' : r.message);
    if (!r.ok) notify(r);
  };

  const { sorted, bestId, cheapestId } = useMemo(() => {
    const sorted = [...baskets].sort((a, b) => totalOf(a) - totalOf(b));
    const fits = sorted.filter((b) => totalOf(b) <= budget);
    const best = [...fits].sort((a, b) => itemCount(b) - itemCount(a) || totalOf(a) - totalOf(b))[0];
    return { sorted, bestId: best?.id, cheapestId: sorted[0].id };
  }, [budget]);

  const fitCount = sorted.filter((b) => totalOf(b) <= budget).length;
  const mySub = sumBy(catalog, (c) => c.pricePaise * (mine[c.id] ?? 0));
  const myCount = sumBy(Object.values(mine), (v) => v);
  const myFees = fees && myCount > 0 ? 3000 : 0;
  const myTotal = mySub + myFees;
  const myLeft = budget - myTotal;
  const pct = Math.min(100, Math.round((myTotal * 100) / budget));

  return (
    <>
      <PageHeader title="CostLens" subtitle="Set your food budget and see which basket fits. All prices here are illustrative demo prices – not real Swiggy or restaurant prices." />

      <form onSubmit={apply} className="card mb-6 flex flex-wrap items-end gap-3 p-4" noValidate>
        <div className="min-w-[180px] flex-1"><Field label="Your budget (₹)" error={err}>
          <div className="relative"><Wallet className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" /><input className="input pl-9" inputMode="decimal" value={text} onChange={(e) => { setText(e.target.value); setErr(''); }} onBlur={() => apply()} aria-label="Food budget in rupees" /></div>
        </Field></div>
        <div className="flex flex-wrap gap-2">{[100, 150, 200, 300].map((v) => <button type="button" key={v} className={`chip ${budget === v * 100 ? 'chip-active' : ''}`} onClick={() => { setText(String(v)); setErr(''); notify(actions.setBudget(v * 100)); }}>₹{v}</button>)}</div>
        <button className="btn-primary" type="submit">Compare</button>
        <p className="w-full text-sm text-stone-600">Budget <b>{formatPaise(budget)}</b> · <b className="text-leaf-700">{fitCount}</b> of {baskets.length} baskets fit</p>
      </form>

      {fitCount === 0 && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">No basket fits {formatPaise(budget)}. The cheapest is {formatPaise(totalOf(sorted[0]))} – try raising your budget.</p>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sorted.map((b) => {
          const total = totalOf(b);
          const fits = total <= budget;
          const best = b.id === bestId;
          return (
            <div key={b.id} className={`card relative p-4 transition ${best ? 'ring-2 ring-leaf-500' : fits ? 'ring-1 ring-leaf-200' : 'opacity-75'}`}>
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {best && <Badge tone="green"><Award className="h-3 w-3" /> Best fit</Badge>}
                {b.id === cheapestId && <Badge tone="blue"><TrendingDown className="h-3 w-3" /> Cheapest</Badge>}
                {b.surplus && <Badge tone="orange">🌱 Surplus pickup</Badge>}
                {fits ? <Badge tone="green"><BadgeCheck className="h-3 w-3" /> Fits budget</Badge> : <Badge tone="red">Over budget</Badge>}
              </div>
              <h3 className="font-display text-base font-bold">{b.emoji} {b.name}</h3>
              <p className="text-xs text-stone-500">{b.blurb}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {b.items.map((i) => <li key={i.name} className="flex justify-between gap-2"><span>{i.qty}× {i.name}</span><span className="tabular-nums">{formatPaise(i.pricePaise * i.qty)}</span></li>)}
                <li className="flex justify-between border-t border-dashed pt-1 text-xs text-stone-500"><span>Subtotal</span><span className="tabular-nums">{formatPaise(subtotal(b))}</span></li>
                <li className="flex justify-between text-xs text-stone-500"><span>{b.feesLabel}</span><span className="tabular-nums">{formatPaise(b.feesPaise)}</span></li>
              </ul>
              <div className="mt-2 flex items-center justify-between border-t pt-2">
                <span className="text-sm font-bold">Total</span>
                <span className="font-display text-xl font-extrabold tabular-nums">{formatPaise(total)}</span>
              </div>
              <p className={`mt-1 text-xs font-semibold ${fits ? 'text-leaf-700' : 'text-red-600'}`}>{fits ? `${formatPaise(budget - total)} left in your budget` : `${formatPaise(total - budget)} over budget`}</p>
            </div>
          );
        })}
      </div>

      <section className="card mt-8 p-5">
        <h2 className="font-display text-lg font-bold">Build your own basket</h2>
        <p className="mb-4 text-xs text-stone-500">Illustrative prices. Add items and watch your budget.</p>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="grid gap-2 sm:grid-cols-2">
            {catalog.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 p-2.5">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{c.emoji} {c.name}</p><p className="text-xs text-stone-500">{formatPaise(c.pricePaise)}</p></div>
                <QtyStepper size="sm" value={mine[c.id] ?? 0} min={0} max={10} onChange={(v) => setMine((m) => ({ ...m, [c.id]: v }))} />
              </div>
            ))}
          </div>
          <div className="h-fit space-y-2 rounded-2xl bg-stone-50 p-4">
            <div className="flex justify-between text-sm"><span>Items ({myCount})</span><span className="tabular-nums">{formatPaise(mySub)}</span></div>
            <label className="flex items-center justify-between text-xs text-stone-600"><span className="flex items-center gap-2"><input type="checkbox" checked={fees} onChange={(e) => setFees(e.target.checked)} className="accent-brand-500" /> Add illustrative delivery fee</span><span className="tabular-nums">{formatPaise(myFees)}</span></label>
            <div className="flex justify-between border-t pt-2 font-bold"><span>Total</span><span className="tabular-nums">{formatPaise(myTotal)}</span></div>
            <div className="h-3 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used"><div className={`h-full transition-all ${myLeft < 0 ? 'bg-red-500' : pct > 85 ? 'bg-amber-500' : 'bg-leaf-500'}`} style={{ width: `${pct}%` }} /></div>
            <p className={`text-sm font-semibold ${myLeft < 0 ? 'text-red-600' : 'text-leaf-700'}`}>{myCount === 0 ? `Budget ${formatPaise(budget)}` : myLeft >= 0 ? `Fits! ${formatPaise(myLeft)} left` : `Over by ${formatPaise(-myLeft)}`}</p>
            {myCount > 0 && <button className="text-xs font-medium text-stone-500 underline" onClick={() => setMine({})}>Clear basket</button>}
          </div>
        </div>
      </section>
    </>
  );
}
