import assert from 'node:assert/strict';
import { formatPaise, parseRupeesToPaise, discountPercent } from './money';
import * as A from './actions';
import { initialState, SPONSOR_MEAL_PAISE } from '../data/seed';
import type { AppState } from './types';

let n = 0;
const t = (name: string, fn: () => void) => { fn(); n++; console.log('  ✓', name); };
const user = (s: AppState): AppState => A.login(s, 'Tester').state;

t('money formatting and parsing use integer paise', () => {
  assert.equal(formatPaise(7900), '₹79');
  assert.equal(formatPaise(12550), '₹125.50');
  assert.equal(formatPaise(120000), '₹1,200');
  assert.equal(parseRupeesToPaise('1,200.5'), 120050);
  assert.equal(parseRupeesToPaise('0.1'), 10);
  assert.equal(parseRupeesToPaise('abc'), null);
  assert.equal(parseRupeesToPaise('-5'), null);
  assert.equal(parseRupeesToPaise('1.234'), null);
  assert.equal(discountPercent(18000, 7900), 56);
});

t('cart quantity updates and respects stock + per-meal limit', () => {
  let s = user(initialState());
  s = A.addToCart(s, 'm1').state;
  s = A.addToCart(s, 'm1').state;
  assert.equal(s.cart[0].qty, 2);
  s = A.setCartQty(s, 'm1', 3).state;
  assert.equal(s.cart[0].qty, 3);
  const r = A.addToCart(s, 'm1');
  assert.equal(r.result.ok, false);
  assert.equal(r.state.cart[0].qty, 3);
  s = A.setCartQty(s, 'm1', 0).state;
  assert.equal(s.cart.length, 0);
});

t('checkout requires ack, decrements stock, totals are exact', () => {
  let s = user(initialState());
  s = A.addToCart(s, 'm2', 2).state; // 2 x 5500
  s = A.addToCart(s, 'm11', 1).state; // 2500
  assert.equal(A.checkout(s, false).result.ok, false);
  const before = s.meals.find((m) => m.id === 'm2')!.qty;
  const out = A.checkout(s, true);
  assert.equal(out.result.ok, true);
  const o = out.result.ok ? out.result.data! : null;
  assert.equal(o!.totalPaise, 13500);
  assert.equal(o!.savingsPaise, 2 * 6500 + 3500);
  assert.equal(out.state.meals.find((m) => m.id === 'm2')!.qty, before - 2);
  assert.equal(out.state.cart.length, 0);
});

t('checkout rejects sold-out / expired / uncollectable combos', () => {
  let s = user(initialState());
  s = A.addToCart(s, 'm9').state; // pickup in 35
  s = A.addToCart(s, 'm10').state; // ready in 45
  const r = A.checkout(s, true);
  assert.equal(r.result.ok, false);
  let e = user(initialState());
  e = A.addToCart(e, 'm1').state;
  e = { ...e, meals: e.meals.map((m) => ({ ...m, pickupBy: Date.now() - 1 })) };
  assert.equal(A.checkout(e, true).result.ok, false);
});

t('token cannot be redeemed twice', () => {
  let s = user(initialState());
  const tok = s.tokens.find((x) => x.status === 'Available')!;
  const a = A.redeemToken(s, tok.id);
  assert.equal(a.result.ok, true);
  s = a.state;
  assert.equal(s.tokens.find((x) => x.id === tok.id)!.status, 'Redeemed');
  const b = A.redeemToken(s, tok.id);
  assert.equal(b.result.ok, false);
  assert.equal(b.state.orders.length, s.orders.length);
});

t('sponsor contributions compute meals; redemption consumes funds; validation', () => {
  let s = user(initialState());
  const avail0 = A.sponsoredAvailable(s);
  const c = A.contributeSponsor(s, '', 60000); // ₹600 => 10 meals
  assert.equal(c.result.ok && c.result.data, 10);
  s = c.state;
  assert.equal(A.sponsoredAvailable(s), avail0 + 10);
  assert.equal(A.contributeSponsor(s, '', null).result.ok, false);
  assert.equal(A.contributeSponsor(s, '', 500).result.ok, false);
  const r = A.redeemSponsored(s, 'so1');
  assert.equal(r.result.ok, true);
  assert.equal(r.state.sponsor.fundsPaise, s.sponsor.fundsPaise - SPONSOR_MEAL_PAISE);
  // no funds -> cannot redeem
  const empty = { ...s, sponsor: { ...s.sponsor, fundsPaise: 5999 } };
  assert.equal(A.redeemSponsored(empty, 'so1').result.ok, false);
});

t('sponsored daily limit', () => {
  let s = user(initialState());
  for (let i = 0; i < 3; i++) s = A.redeemSponsored(s, 'so2').state;
  assert.equal(A.redeemSponsored(s, 'so2').result.ok, false);
});

t('group order: create, join, validate, combine, place once', () => {
  let s = user(initialState());
  const created = A.createGroup(s, 'Dinner squad');
  assert.equal(created.result.ok, true);
  s = created.state;
  const code = created.result.ok ? created.result.data! : '';
  assert.match(code, /^FB-[A-Z0-9]{4}$/);
  assert.equal(A.joinGroup(s, 'FB-NOPE', 'Sam').result.ok, false);
  s = A.joinGroup(s, code.toLowerCase(), 'Sam').state;
  assert.equal(A.joinGroup(s, code, 'sam').result.ok, false); // duplicate name
  s = A.setGroupItem(s, code, 'Tester', 'm5', 2).state;
  s = A.setGroupItem(s, code, 'Sam', 'm5', 1).state;
  s = A.setGroupItem(s, code, 'Sam', 'm11', 1).state;
  const g = s.groups.find((x) => x.code === code)!;
  const lines = A.groupLines(g);
  assert.equal(lines.find((l) => l.mealId === 'm5')!.qty, 3);
  assert.equal(A.placeGroupOrder(s, code, 'Sam').result.ok, false); // not host
  const placed = A.placeGroupOrder(s, code, 'Tester');
  assert.equal(placed.result.ok, true);
  const o = placed.result.ok ? placed.result.data! : null;
  assert.equal(o!.totalPaise, 3 * 3500 + 2500);
  assert.equal(A.placeGroupOrder(placed.state, code, 'Tester').result.ok, false);
});

t('budget validation', () => {
  const s = initialState();
  assert.equal(A.setBudget(s, null).result.ok, false);
  assert.equal(A.setBudget(s, 500).result.ok, false);
  assert.equal(A.setBudget(s, 20000).state.budgetPaise, 20000);
});

console.log(`\n${n} test groups passed`);
