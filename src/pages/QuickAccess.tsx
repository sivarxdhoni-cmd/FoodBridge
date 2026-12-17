import { useMemo, useState } from 'react';
import { Zap } from 'lucide-react';
import { useStore } from '../lib/store';
import { useNow, MIN } from '../lib/time';
import { isLive } from '../lib/actions';
import { CardSkeletonGrid, EmptyState, PageHeader, SafetyNotice, useFakeLoad } from '../components/ui';
import { MealCard } from '../components/MealCard';

const WINDOWS = [0, 15, 30, 45] as const;

export default function QuickAccess() {
  const { state } = useStore();
  const now = useNow(15_000);
  const loading = useFakeLoad(500);
  const [win, setWin] = useState<(typeof WINDOWS)[number]>(15);

  const list = useMemo(
    () => state.meals.filter((m) => isLive(m, now) && m.readyAt <= now + win * MIN).sort((a, b) => a.readyAt - b.readyAt || a.pickupBy - b.pickupBy),
    [state.meals, now, win],
  );

  return (
    <>
      <PageHeader title="Quick Food Access" subtitle="Meals you can collect soon. Pick a pickup slot and add to cart." />
      <div className="mb-5"><SafetyNotice compact /></div>
      <div className="card mb-5 flex flex-wrap items-center gap-2 p-4">
        <Zap className="h-5 w-5 text-brand-500" />
        <span className="mr-2 text-sm font-semibold">Ready within</span>
        {WINDOWS.map((w) => (
          <button key={w} className={`chip !px-4 !py-2 ${win === w ? 'chip-active' : ''}`} onClick={() => setWin(w)} aria-pressed={win === w}>{w === 0 ? 'Ready now' : `${w} min`}</button>
        ))}
      </div>
      {loading ? (
        <CardSkeletonGrid n={3} />
      ) : list.length === 0 ? (
        <EmptyState emoji="⏳" title={`Nothing ready ${win === 0 ? 'right now' : `within ${win} minutes`}`} text="Try a longer window to see meals that will be ready soon." action={<button className="btn-primary" onClick={() => setWin(45)}>Show next 45 minutes</button>} />
      ) : (
        <>
          <p className="mb-3 text-sm text-stone-500">{list.length} meal{list.length > 1 ? 's' : ''} ready {win === 0 ? 'now' : `within ${win} min`}</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((m) => <MealCard key={m.id} meal={m} showSlots />)}
          </div>
        </>
      )}
    </>
  );
}
