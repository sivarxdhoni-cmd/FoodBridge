import { ArrowRight, Coins, HandHeart, PiggyBank, Receipt, Sparkles, UtensilsCrossed } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatPaise, sumBy } from '../lib/money';
import { useNow } from '../lib/time';
import { isLive, sponsoredAvailable } from '../lib/actions';
import { SPONSOR_MEAL_PAISE } from '../data/seed';
import { navigate } from '../lib/router';
import { EmptyState, SafetyNotice, StatCard } from '../components/ui';
import { MealCard } from '../components/MealCard';
import { OrderRow } from './Orders';

export default function Dashboard() {
  const { state } = useStore();
  const now = useNow();
  const live = state.meals.filter((m) => isLive(m, now));
  const tokens = state.tokens.filter((t) => t.status === 'Available').length;
  const savings = sumBy(state.orders, (o) => o.savingsPaise);
  const supported = Math.floor(state.sponsor.totalContributedPaise / SPONSOR_MEAL_PAISE);
  const featured = [...live].sort((a, b) => (b.originalPaise - b.pricePaise) / b.originalPaise - (a.originalPaise - a.pricePaise) / a.originalPaise).slice(0, 3);

  return (
    <>
      <div className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 p-6 text-white shadow-lg">
        <p className="text-sm font-medium text-brand-100">Hello, {state.user?.name} 👋</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Good food shouldn't break your budget.</h1>
        <p className="mt-2 max-w-xl text-sm text-brand-50">Grab discounted surplus meals, claim sponsored meals, or pay one forward for a fellow student.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn bg-white text-brand-700 hover:bg-brand-50" onClick={() => navigate('/meals')}><UtensilsCrossed className="h-4 w-4" /> Browse meals</button>
          <button className="btn bg-brand-600/60 text-white ring-1 ring-white/40 hover:bg-brand-600" onClick={() => navigate('/quick')}>Quick pickup</button>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <button className="text-left" onClick={() => navigate('/meals')}><StatCard icon={<UtensilsCrossed className="h-5 w-5" />} label="Affordable meals" value={live.length} hint={`${sumBy(live, (m) => m.qty)} portions left`} /></button>
        <button className="text-left" onClick={() => navigate('/sponsor')}><StatCard icon={<HandHeart className="h-5 w-5" />} label="Sponsored meals" value={sponsoredAvailable(state)} hint="Free to redeem" tone="green" /></button>
        <button className="text-left" onClick={() => navigate('/wallet')}><StatCard icon={<Coins className="h-5 w-5" />} label="Community tokens" value={tokens} hint="Available" tone="purple" /></button>
        <StatCard icon={<PiggyBank className="h-5 w-5" />} label="Estimated savings" value={formatPaise(savings)} hint="From your demo orders" tone="green" />
        <StatCard icon={<Sparkles className="h-5 w-5" />} label="Meals supported" value={supported} hint={`${state.sponsor.mealsRedeemed} served`} tone="blue" />
      </div>

      <div className="mb-8"><SafetyNotice compact /></div>

      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Top deals right now</h2>
          <button className="flex items-center gap-1 text-sm font-semibold text-brand-600" onClick={() => navigate('/meals')}>See all <ArrowRight className="h-4 w-4" /></button>
        </div>
        {featured.length === 0 ? <EmptyState emoji="🍽️" title="No meals available right now" text="New surplus meals are posted through the day." /> : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{featured.map((m) => <MealCard key={m.id} meal={m} />)}</div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent demo orders</h2>
          <button className="flex items-center gap-1 text-sm font-semibold text-brand-600" onClick={() => navigate('/orders')}>All orders <ArrowRight className="h-4 w-4" /></button>
        </div>
        {state.orders.length === 0 ? <EmptyState emoji="🧾" title="No orders yet" text="Place your first demo order to see it here." action={<button className="btn-primary" onClick={() => navigate('/meals')}><Receipt className="h-4 w-4" /> Find a meal</button>} /> : (
          <div className="space-y-2">{state.orders.slice(0, 5).map((o) => <OrderRow key={o.id} order={o} />)}</div>
        )}
      </section>
    </>
  );
}
