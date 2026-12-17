import { useState, type ReactNode } from 'react';
import { Calculator, Coins, HandHeart, Home, LogOut, MoreHorizontal, RotateCcw, Receipt, ShoppingCart, Timer, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { navigate, useRoute, type Route } from '../lib/router';
import { useStore } from '../lib/store';
import { Modal, useNotify } from './ui';

interface Item { to: Route; label: string; icon: LucideIcon }
const items: Item[] = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/meals', label: 'Surplus Meals', icon: UtensilsCrossed },
  { to: '/quick', label: 'Quick Access', icon: Timer },
  { to: '/sponsor', label: 'Sponsor-a-Meal', icon: HandHeart },
  { to: '/wallet', label: 'Community Wallet', icon: Coins },
  { to: '/group', label: 'Group Order', icon: Users },
  { to: '/costlens', label: 'CostLens', icon: Calculator },
  { to: '/orders', label: 'My Orders', icon: Receipt },
];

export const DISCLAIMER = 'Hackathon prototype – all prices, meals and transactions are illustrative.';

function Logo() {
  return (
    <button onClick={() => navigate('/')} className="flex items-center gap-2" aria-label="FoodBridge home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-xl shadow-sm">🍱</span>
      <span className="text-left leading-tight">
        <span className="block font-display text-lg font-extrabold text-stone-900">Food<span className="text-brand-500">Bridge</span></span>
        <span className="block text-[10px] font-medium text-stone-400">Affordable food for students</span>
      </span>
    </button>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const route = useRoute();
  const { state, actions } = useStore();
  const notify = useNotify();
  const [more, setMore] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const cartCount = state.cart.reduce((a, l) => a + l.qty, 0);

  const bottom: { to: Route | 'more'; label: string; icon: LucideIcon }[] = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/meals', label: 'Meals', icon: UtensilsCrossed },
    { to: '/quick', label: 'Quick', icon: Timer },
    { to: '/cart', label: 'Cart', icon: ShoppingCart },
    { to: 'more', label: 'More', icon: MoreHorizontal },
  ];

  return (
    <div className="min-h-screen lg:pl-64">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-stone-200 bg-white p-4 lg:flex">
        <Logo />
        <nav className="mt-6 flex-1 space-y-1" aria-label="Main">
          {items.map(({ to, label, icon: Icon }) => (
            <button key={to} onClick={() => navigate(to)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${route === to ? 'bg-brand-50 text-brand-700' : 'text-stone-600 hover:bg-stone-100'}`} aria-current={route === to ? 'page' : undefined}>
              <Icon className="h-5 w-5" /> {label}
            </button>
          ))}
        </nav>
        <div className="space-y-2 border-t border-stone-100 pt-3">
          <div className="rounded-xl bg-stone-50 px-3 py-2 text-xs text-stone-500">Demo mode · <b className="text-stone-700">{state.user?.name}</b></div>
          <button className="btn-secondary w-full" onClick={() => setConfirmReset(true)}><RotateCcw className="h-4 w-4" /> Reset demo data</button>
          <button className="btn-secondary w-full" onClick={() => actions.logout()}><LogOut className="h-4 w-4" /> Exit demo mode</button>
        </div>
      </aside>

      {/* top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white/90 px-4 py-2.5 backdrop-blur lg:px-8">
        <div className="lg:hidden"><Logo /></div>
        <div className="hidden text-sm text-stone-500 lg:block">Hi, <b className="text-stone-800">{state.user?.name}</b> 👋</div>
        <button onClick={() => navigate('/cart')} className="relative rounded-xl p-2 hover:bg-stone-100" aria-label={`Cart, ${cartCount} items`}>
          <ShoppingCart className="h-6 w-6" />
          {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">{cartCount}</span>}
        </button>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-32 pt-5 lg:px-8 lg:pb-10">
        {children}
        <footer className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white p-3 text-center text-xs text-stone-500">
          <b>{DISCLAIMER}</b> Not affiliated with or connected to Swiggy or any real restaurant. No real payments are processed and no personal data is collected.
        </footer>
      </main>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Primary">
        {bottom.map(({ to, label, icon: Icon }) => {
          const active = to === route || (to === 'more' && ['/sponsor', '/wallet', '/group', '/costlens', '/orders'].includes(route));
          return (
            <button key={to} onClick={() => (to === 'more' ? setMore(true) : navigate(to))} className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? 'text-brand-600' : 'text-stone-500'}`}>
              <Icon className="h-5 w-5" />
              {label}
              {to === '/cart' && cartCount > 0 && <span className="absolute right-[28%] top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
            </button>
          );
        })}
      </nav>

      <Modal open={more} onClose={() => setMore(false)} title="More">
        <div className="grid grid-cols-2 gap-3">
          {items.filter((i) => !['/', '/meals', '/quick'].includes(i.to)).map(({ to, label, icon: Icon }) => (
            <button key={to} className="flex flex-col items-center gap-2 rounded-2xl bg-stone-50 p-4 text-sm font-semibold hover:bg-brand-50" onClick={() => { setMore(false); navigate(to); }}>
              <Icon className="h-6 w-6 text-brand-500" /> {label}
            </button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button className="btn-secondary" onClick={() => { setMore(false); setConfirmReset(true); }}><RotateCcw className="h-4 w-4" /> Reset demo</button>
          <button className="btn-secondary" onClick={() => { setMore(false); actions.logout(); }}><LogOut className="h-4 w-4" /> Exit demo</button>
        </div>
      </Modal>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset demo data?">
        <p className="text-sm text-stone-600">This restores all meals, tokens, sponsor funds, groups and orders to their starting demo values.</p>
        <div className="mt-4 flex gap-2">
          <button className="btn-secondary flex-1" onClick={() => setConfirmReset(false)}>Cancel</button>
          <button className="btn-primary flex-1" onClick={() => { notify(actions.resetDemo()); setConfirmReset(false); }}>Reset</button>
        </div>
      </Modal>
    </div>
  );
}
