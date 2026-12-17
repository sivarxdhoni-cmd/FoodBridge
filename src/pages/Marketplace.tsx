import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../lib/store';
import { useNow } from '../lib/time';
import { formatPaise } from '../lib/money';
import { isLive } from '../lib/actions';
import type { Category, Diet } from '../lib/types';
import { CardSkeletonGrid, EmptyState, PageHeader, SafetyNotice, useFakeLoad } from '../components/ui';
import { MealCard } from '../components/MealCard';

const CATS: Category[] = ['North Indian', 'South Indian', 'Rolls & Wraps', 'Rice & Bowls', 'Snacks', 'Desserts'];
type Sort = 'soonest' | 'price' | 'discount';

export default function Marketplace() {
  const { state } = useStore();
  const now = useNow();
  const loading = useFakeLoad(600);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'All'>('All');
  const [diet, setDiet] = useState<Diet | 'all'>('all');
  const [maxRupees, setMaxRupees] = useState(200);
  const [sort, setSort] = useState<Sort>('soonest');
  const [showSold, setShowSold] = useState(false);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return state.meals
      .filter((m) => (showSold ? now < m.pickupBy : isLive(m, now)))
      .filter((m) => cat === 'All' || m.category === cat)
      .filter((m) => diet === 'all' || m.diet === diet)
      .filter((m) => m.pricePaise <= maxRupees * 100)
      .filter((m) => !term || `${m.name} ${m.vendor} ${m.category} ${m.area}`.toLowerCase().includes(term))
      .sort((a, b) =>
        sort === 'price' ? a.pricePaise - b.pricePaise
        : sort === 'discount' ? (b.originalPaise - b.pricePaise) / b.originalPaise - (a.originalPaise - a.pricePaise) / a.originalPaise
        : a.pickupBy - b.pickupBy);
  }, [state.meals, q, cat, diet, maxRupees, sort, showSold, now]);

  const reset = () => { setQ(''); setCat('All'); setDiet('all'); setMaxRupees(200); setShowSold(false); };

  return (
    <>
      <PageHeader title="Surplus Meals" subtitle="Freshly prepared meals from nearby restaurants and hostel messes, at student-friendly prices." />
      <div className="mb-5"><SafetyNotice /></div>

      <div className="card mb-5 space-y-3 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input className="input pl-9" placeholder="Search meals, restaurants, areas…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search meals" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter">
          {(['All', ...CATS] as const).map((c) => (
            <button key={c} className={`chip ${cat === c ? 'chip-active' : ''}`} onClick={() => setCat(c)} aria-pressed={cat === c}>{c}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex gap-2" role="group" aria-label="Diet filter">
            {([['all', 'All'], ['veg', '🟢 Veg'], ['non-veg', '🔴 Non-veg']] as const).map(([v, l]) => (
              <button key={v} className={`chip ${diet === v ? 'chip-active' : ''}`} onClick={() => setDiet(v)} aria-pressed={diet === v}>{l}</button>
            ))}
          </div>
          <label className="flex min-w-[200px] flex-1 items-center gap-3 text-xs font-semibold text-stone-600">
            <SlidersHorizontal className="h-4 w-4" /> Max price <span className="w-12 text-brand-600">{formatPaise(maxRupees * 100)}</span>
            <input type="range" min={20} max={200} step={10} value={maxRupees} onChange={(e) => setMaxRupees(Number(e.target.value))} className="flex-1 accent-brand-500" aria-label="Maximum price" />
          </label>
          <select className="input !w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
            <option value="soonest">Closing soonest</option>
            <option value="price">Price: low to high</option>
            <option value="discount">Biggest discount</option>
          </select>
          <label className="flex items-center gap-2 text-xs font-medium text-stone-600">
            <input type="checkbox" checked={showSold} onChange={(e) => setShowSold(e.target.checked)} className="accent-brand-500" /> Show sold-out
          </label>
        </div>
      </div>

      {loading ? (
        <CardSkeletonGrid />
      ) : list.length === 0 ? (
        <EmptyState emoji="🔍" title="No meals match your filters" text="Try a higher max price, a different category, or clear your search." action={<button className="btn-primary" onClick={reset}>Clear filters</button>} />
      ) : (
        <>
          <p className="mb-3 text-sm text-stone-500">{list.length} meal{list.length > 1 ? 's' : ''} available</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((m) => <MealCard key={m.id} meal={m} />)}
          </div>
        </>
      )}
    </>
  );
}
