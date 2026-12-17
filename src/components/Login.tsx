import { useState } from 'react';
import { Coins, HandHeart, Sparkles, Timer, Users, Calculator } from 'lucide-react';
import { useStore } from '../lib/store';
import { Field, useNotify } from './ui';
import { DISCLAIMER } from './Layout';

export function Login() {
  const { actions } = useStore();
  const notify = useNotify();
  const [name, setName] = useState('');
  const [err, setErr] = useState('');

  const enter = (n: string) => {
    const r = actions.login(n);
    if (!r.ok) setErr(r.message);
    else notify(r);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-amber-50 to-white p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500 text-4xl shadow-lg">🍱</div>
          <h1 className="font-display text-3xl font-extrabold">Food<span className="text-brand-500">Bridge</span></h1>
          <p className="mt-1 text-stone-500">Affordable food for students</p>
        </div>

        <div className="card space-y-4 p-6 shadow-lg">
          <button className="btn-primary w-full py-3 text-base" onClick={() => enter('Aarav (demo)')}>
            <Sparkles className="h-5 w-5" /> Continue as Aarav (demo student)
          </button>
          <div className="flex items-center gap-3 text-xs text-stone-400"><span className="h-px flex-1 bg-stone-200" />or use a nickname<span className="h-px flex-1 bg-stone-200" /></div>
          <form onSubmit={(e) => { e.preventDefault(); enter(name); }} className="space-y-3">
            <Field label="Display name" error={err} hint="Use a nickname – don't enter personal or sensitive information.">
              <input className="input" value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} placeholder="e.g. Sam" maxLength={24} autoComplete="off" />
            </Field>
            <button type="submit" className="btn-secondary w-full">Enter demo mode</button>
          </form>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs text-stone-500">
          {[[Sparkles, 'Surplus meals'], [HandHeart, 'Sponsor-a-Meal'], [Coins, 'Community tokens'], [Users, 'Group orders'], [Timer, 'Quick pickup'], [Calculator, 'CostLens']].map(([Icon, l]) => {
            const I = Icon as typeof Sparkles;
            return <span key={l as string} className="flex items-center gap-1 rounded-full bg-white px-3 py-1 ring-1 ring-stone-200"><I className="h-3 w-3 text-brand-500" />{l as string}</span>;
          })}
        </div>
        <p className="mt-5 text-center text-xs font-medium text-stone-500">{DISCLAIMER}<br />Not affiliated with Swiggy. No real payments or personal data.</p>
      </div>
    </div>
  );
}
