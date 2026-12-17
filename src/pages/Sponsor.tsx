import { useState } from 'react';
import { Gift, Heart, Utensils, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatPaise, parseRupeesToPaise } from '../lib/money';
import { SPONSOR_MEAL_PAISE, sponsoredOffers, MAX_SPONSORED_PER_DAY } from '../data/seed';
import { mealsForAmount, sponsoredAvailable } from '../lib/actions';
import { fmtDateTime } from '../lib/time';
import type { Order } from '../lib/types';
import { EmptyState, Field, MealImage, Modal, PageHeader, StatCard, useNotify } from '../components/ui';
import { OrderSummary } from './Orders';

export default function Sponsor() {
  const { state, actions } = useStore();
  const notify = useNotify();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('600');
  const [err, setErr] = useState('');
  const [voucher, setVoucher] = useState<Order | null>(null);

  const paise = parseRupeesToPaise(amount);
  const meals = paise ? mealsForAmount(paise) : 0;
  const remainder = paise ? paise - meals * SPONSOR_MEAL_PAISE : 0;
  const available = sponsoredAvailable(state);
  const supported = Math.floor(state.sponsor.totalContributedPaise / SPONSOR_MEAL_PAISE);

  const contribute = (e: React.FormEvent) => {
    e.preventDefault();
    const r = actions.contributeSponsor(name, paise);
    setErr(r.ok ? '' : r.message);
    notify(r);
    if (r.ok) setAmount('600');
  };

  const redeem = (id: string) => {
    const r = actions.redeemSponsored(id);
    notify(r);
    if (r.ok && r.data) setVoucher(r.data);
  };

  return (
    <>
      <PageHeader title="Sponsor-a-Meal" subtitle={`Alumni, faculty and well-wishers fund meals for students. Each sponsored meal is worth up to ${formatPaise(SPONSOR_MEAL_PAISE)}.`} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<Heart className="h-5 w-5" />} label="Meals funded" value={supported} hint="Total sponsored so far" tone="orange" />
        <StatCard icon={<Utensils className="h-5 w-5" />} label="Meals served" value={state.sponsor.mealsRedeemed} hint="Redeemed by students" tone="green" />
        <StatCard icon={<Gift className="h-5 w-5" />} label="Available now" value={available} hint="Ready to redeem" tone="blue" />
        <StatCard icon={<Users className="h-5 w-5" />} label="Total contributed" value={formatPaise(state.sponsor.totalContributedPaise)} hint="Demo funds" tone="purple" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card h-fit p-5">
          <h2 className="font-display text-lg font-bold">I want to sponsor</h2>
          <form onSubmit={contribute} className="mt-3 space-y-3" noValidate>
            <Field label="Sponsor name (optional)" hint="Leave blank to stay anonymous. Use a nickname.">
              <input className="input" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder="Anonymous" />
            </Field>
            <Field label="Contribution amount (₹)" error={err}>
              <input className="input" inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value); setErr(''); }} placeholder="600" aria-label="Contribution amount in rupees" />
            </Field>
            <div className="flex flex-wrap gap-2">
              {[60, 300, 600, 1200, 3000].map((v) => <button type="button" key={v} className="chip" onClick={() => { setAmount(String(v)); setErr(''); }}>₹{v.toLocaleString('en-IN')}</button>)}
            </div>
            <div className="rounded-2xl bg-brand-50 p-4 text-center">
              {paise && paise >= 1000 ? (
                <>
                  <div className="font-display text-4xl font-extrabold text-brand-600">{meals}</div>
                  <div className="text-sm font-semibold text-brand-800">meal{meals === 1 ? '' : 's'} supported</div>
                  <div className="mt-1 text-xs text-stone-500">{formatPaise(paise)} ÷ {formatPaise(SPONSOR_MEAL_PAISE)} per meal{remainder > 0 ? ` · ${formatPaise(remainder)} carries over to the next meal` : ''}</div>
                </>
              ) : (
                <div className="text-sm text-stone-500">Enter an amount (min ₹10) to see how many meals it can support.</div>
              )}
            </div>
            <button className="btn-primary w-full py-3" type="submit"><Heart className="h-4 w-4" /> Contribute (demo)</button>
            <p className="text-center text-xs text-stone-400">Simulated – no money is charged.</p>
          </form>

          <h3 className="mt-6 text-sm font-bold text-stone-700">Recent sponsors</h3>
          <ul className="mt-2 divide-y text-sm">
            {state.sponsor.contributions.slice(0, 5).map((c) => (
              <li key={c.id} className="flex justify-between py-2"><span>{c.name}<span className="block text-xs text-stone-400">{fmtDateTime(c.createdAt)}</span></span><span className="font-semibold tabular-nums">{formatPaise(c.amountPaise)}</span></li>
            ))}
          </ul>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Sponsored meals for students</h2>
            <span className="rounded-full bg-leaf-100 px-3 py-1 text-xs font-bold text-leaf-700">{available} available</span>
          </div>
          <p className="mb-3 text-xs text-stone-500">Free for students in this demo · up to {MAX_SPONSORED_PER_DAY} per day.</p>
          {available < 1 ? (
            <EmptyState emoji="🙏" title="No sponsored meals right now" text="All funded meals have been claimed. Contribute to fund more." />
          ) : (
            <div className="space-y-3">
              {sponsoredOffers.map((o) => (
                <div key={o.id} className="card flex gap-3 p-3">
                  <MealImage src={o.image} emoji={o.emoji} alt={o.name} className="h-20 w-20 shrink-0 rounded-xl" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="font-display text-sm font-semibold">{o.name}</h3>
                    <p className="text-xs text-stone-500">{o.partner}</p>
                    <p className="text-xs text-stone-400">{o.description}</p>
                    <button className="btn-green mt-auto self-start !px-3 !py-1.5" onClick={() => redeem(o.id)}>Redeem free meal</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal open={!!voucher} onClose={() => setVoucher(null)} title="Sponsored meal redeemed 💚">
        {voucher && <><p className="mb-3 text-sm text-stone-600">Show this code at the partner counter. Thank you to our sponsors!</p><OrderSummary order={voucher} /></>}
      </Modal>
    </>
  );
}
