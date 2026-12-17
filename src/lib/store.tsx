import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Out } from './types';
import { STATE_VERSION, initialState } from '../data/seed';
import * as A from './actions';

const KEY = 'foodbridge:v1';

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as AppState;
      if (p && p.version === STATE_VERSION && Array.isArray(p.meals) && Array.isArray(p.orders) && Array.isArray(p.tokens) && Array.isArray(p.groups) && p.sponsor) {
        return A.refreshStaleMeals(p);
      }
    }
  } catch {
    /* corrupted or unavailable storage – fall through to a fresh demo state */
  }
  return initialState();
}

function persist(s: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full / blocked – the demo still works in memory */
  }
}

function buildActions(apply: <T>(fn: (s: AppState) => Out<T>) => Out<T>['result']) {
  return {
    login: (name: string) => apply((s) => A.login(s, name)),
    logout: () => apply((s) => A.logout(s)),
    resetDemo: () => apply((s) => A.resetDemo(s)),
    addToCart: (id: string, qty = 1, slot?: string) => apply((s) => A.addToCart(s, id, qty, slot)),
    setCartQty: (id: string, qty: number) => apply((s) => A.setCartQty(s, id, qty)),
    removeFromCart: (id: string) => apply((s) => A.removeFromCart(s, id)),
    clearCart: () => apply((s) => A.clearCart(s)),
    checkout: (ack: boolean) => apply((s) => A.checkout(s, ack)),
    contributeSponsor: (name: string, paise: number | null) => apply((s) => A.contributeSponsor(s, name, paise)),
    redeemSponsored: (offerId: string) => apply((s) => A.redeemSponsored(s, offerId)),
    sponsorTokens: (donor: string, msg: string, n: number) => apply((s) => A.sponsorTokens(s, donor, msg, n)),
    redeemToken: (id: string) => apply((s) => A.redeemToken(s, id)),
    createGroup: (name: string) => apply((s) => A.createGroup(s, name)),
    joinGroup: (code: string, name: string) => apply((s) => A.joinGroup(s, code, name)),
    addDemoFriend: (code: string) => apply((s) => A.addDemoFriend(s, code)),
    setGroupItem: (code: string, member: string, mealId: string, qty: number) => apply((s) => A.setGroupItem(s, code, member, mealId, qty)),
    placeGroupOrder: (code: string, actingAs: string) => apply((s) => A.placeGroupOrder(s, code, actingAs)),
    setBudget: (paise: number | null) => apply((s) => A.setBudget(s, paise)),
  };
}

type Store = { state: AppState; actions: ReturnType<typeof buildActions> };
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // The ref is the source of truth so rapid double-clicks always see the latest state
  // (this is what makes "token can only be redeemed once" hold even under fast clicking).
  const ref = useRef<AppState>(null as unknown as AppState);
  if (ref.current === null) ref.current = load();
  const [state, setState] = useState<AppState>(ref.current);

  const apply = useCallback(<T,>(fn: (s: AppState) => Out<T>) => {
    const { state: next, result } = fn(ref.current);
    if (next !== ref.current) {
      ref.current = next;
      setState(next);
      persist(next);
    }
    return result;
  }, []);

  const actions = useMemo(() => buildActions(apply), [apply]);
  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const c = useContext(Ctx);
  if (!c) throw new Error('useStore must be used inside StoreProvider');
  return c;
}
