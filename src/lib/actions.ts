import type { AppState, CartLine, Group, Meal, Order, OrderLine, Out, OrderType, Token } from './types';
import { DEMO_GROUP_CODE, MAX_PER_MEAL, MAX_SPONSORED_PER_DAY, SPONSOR_MEAL_PAISE, TOKEN_VALUE_PAISE, freshMeals, initialState, sponsoredOffers } from '../data/seed';
import { formatPaise } from './money';
import { MIN, fmtTime, sameDay } from './time';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const rand = (n: number) => Array.from({ length: n }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const fail = (s: AppState, message: string): Out<never> => ({ state: s, result: { ok: false, message } });
const ok = <T = undefined>(state: AppState, message: string, data?: T): Out<T> => ({ state, result: { ok: true, message, data } });

export const isExpired = (m: Meal, now: number) => now >= m.pickupBy;
export const isLive = (m: Meal, now: number) => !isExpired(m, now) && m.qty > 0;

export function foodSafetyNote(m: Meal): string {
  const hold =
    m.storage === 'hot'
      ? 'Held hot at 60°C or above after cooking.'
      : m.storage === 'cold'
        ? 'Kept refrigerated at 5°C or below until pickup.'
        : 'Freshly made and stored covered; not kept past its pickup window.';
  return `${hold} Eat within ${m.consumeWithinHrs} h of pickup.`;
}

// ---------------- session ----------------
export function login(s: AppState, name: string): Out {
  const n = name.trim();
  if (n.length < 2) return fail(s, 'Enter a display name with at least 2 characters (a nickname is fine).');
  if (n.length > 24) return fail(s, 'Display name must be 24 characters or fewer.');
  return ok({ ...s, user: { name: n } }, `Welcome, ${n}! You are in demo mode.`);
}
export function logout(s: AppState): Out {
  return ok({ ...s, user: null }, 'You have left demo mode.');
}
export function resetDemo(s: AppState): Out {
  return ok({ ...initialState(), user: s.user }, 'Demo data reset to defaults.');
}

// ---------------- cart ----------------
export function addToCart(s: AppState, mealId: string, qty = 1, slotLabel?: string): Out {
  const meal = s.meals.find((m) => m.id === mealId);
  if (!meal) return fail(s, 'That meal no longer exists.');
  const now = Date.now();
  if (isExpired(meal, now)) return fail(s, `Pickup window for ${meal.name} has closed.`);
  const existing = s.cart.find((l) => l.mealId === mealId);
  const newQty = (existing?.qty ?? 0) + qty;
  if (meal.qty <= 0) return fail(s, `${meal.name} is sold out.`);
  if (newQty > meal.qty) return fail(s, `Only ${meal.qty} of ${meal.name} left.`);
  if (newQty > MAX_PER_MEAL) return fail(s, `Limit is ${MAX_PER_MEAL} per meal so more students can eat.`);
  const cart: CartLine[] = existing
    ? s.cart.map((l) => (l.mealId === mealId ? { ...l, qty: newQty, slotLabel: slotLabel ?? l.slotLabel } : l))
    : [...s.cart, { mealId, qty: newQty, slotLabel }];
  return ok({ ...s, cart }, `${meal.name} added to cart.`);
}

export function setCartQty(s: AppState, mealId: string, qty: number): Out {
  if (qty <= 0) return removeFromCart(s, mealId);
  const meal = s.meals.find((m) => m.id === mealId);
  if (!meal) return fail(s, 'That meal no longer exists.');
  if (qty > meal.qty) return fail(s, `Only ${meal.qty} of ${meal.name} left.`);
  if (qty > MAX_PER_MEAL) return fail(s, `Limit is ${MAX_PER_MEAL} per meal.`);
  return ok({ ...s, cart: s.cart.map((l) => (l.mealId === mealId ? { ...l, qty } : l)) }, 'Cart updated.');
}
export function removeFromCart(s: AppState, mealId: string): Out {
  return ok({ ...s, cart: s.cart.filter((l) => l.mealId !== mealId) }, 'Item removed.');
}
export function clearCart(s: AppState): Out {
  return ok({ ...s, cart: [] }, 'Cart cleared.');
}

// ---------------- shared line validation ----------------
interface Checked {
  lines: OrderLine[];
  totalPaise: number;
  savingsPaise: number;
  readyAt: number;
  pickupBy: number;
}
function checkLines(meals: Meal[], wanted: { mealId: string; qty: number; slotLabel?: string }[], now: number): { error: string } | Checked {
  if (wanted.length === 0) return { error: 'Nothing to order yet.' };
  const lines: OrderLine[] = [];
  let total = 0, savings = 0, readyAt = 0, pickupBy = Infinity;
  for (const w of wanted) {
    const m = meals.find((x) => x.id === w.mealId);
    if (!m) return { error: 'An item in your basket is no longer available.' };
    if (isExpired(m, now)) return { error: `Pickup window for ${m.name} has closed. Please remove it.` };
    if (m.qty < w.qty) return { error: m.qty === 0 ? `${m.name} just sold out.` : `Only ${m.qty} of ${m.name} left.` };
    lines.push({ name: m.name, qty: w.qty, pricePaise: m.pricePaise, slotLabel: w.slotLabel });
    total += m.pricePaise * w.qty;
    savings += (m.originalPaise - m.pricePaise) * w.qty;
    readyAt = Math.max(readyAt, m.readyAt);
    pickupBy = Math.min(pickupBy, m.pickupBy);
  }
  if (readyAt >= pickupBy) {
    return { error: `These items can't be collected together: the last is ready at ${fmtTime(readyAt)} but the earliest pickup window closes at ${fmtTime(pickupBy)}. Order them separately.` };
  }
  return { lines, totalPaise: total, savingsPaise: savings, readyAt, pickupBy };
}

function decrementStock(meals: Meal[], lines: { mealId: string; qty: number }[]): Meal[] {
  return meals.map((m) => {
    const used = lines.filter((l) => l.mealId === m.id).reduce((a, l) => a + l.qty, 0);
    return used ? { ...m, qty: m.qty - used } : m;
  });
}

function makeOrder(type: OrderType, title: string, c: Checked, note?: string): Order {
  return {
    id: uid('o'),
    type,
    title,
    lines: c.lines,
    totalPaise: c.totalPaise,
    savingsPaise: c.savingsPaise,
    createdAt: Date.now(),
    readyAt: c.readyAt,
    pickupBy: c.pickupBy,
    code: `FB-${rand(6)}`,
    note,
  };
}

export function checkout(s: AppState, ackSafety: boolean): Out<Order> {
  if (s.cart.length === 0) return fail(s, 'Your cart is empty.');
  if (!ackSafety) return fail(s, 'Please confirm you have read the pickup-time and food-safety notice.');
  const checked = checkLines(s.meals, s.cart, Date.now());
  if ('error' in checked) return fail(s, checked.error);
  const order = makeOrder('surplus', 'Surplus meal order', checked);
  return ok({ ...s, meals: decrementStock(s.meals, s.cart), cart: [], orders: [order, ...s.orders] }, 'Order placed (demo – no real payment).', order);
}

// ---------------- sponsor ----------------
export const mealsForAmount = (paise: number) => Math.floor(paise / SPONSOR_MEAL_PAISE);
export const sponsoredAvailable = (s: AppState) => Math.floor(s.sponsor.fundsPaise / SPONSOR_MEAL_PAISE);

export function contributeSponsor(s: AppState, name: string, amountPaise: number | null): Out<number> {
  if (amountPaise === null) return fail(s, 'Enter a valid amount in rupees, e.g. 600 or 600.50.');
  if (amountPaise < 1000) return fail(s, 'Minimum demo contribution is ₹10.');
  if (amountPaise > 5_000_000) return fail(s, 'Maximum demo contribution is ₹50,000.');
  const n = name.trim().slice(0, 30) || 'Anonymous';
  const meals = mealsForAmount(amountPaise);
  const sponsor = {
    ...s.sponsor,
    fundsPaise: s.sponsor.fundsPaise + amountPaise,
    totalContributedPaise: s.sponsor.totalContributedPaise + amountPaise,
    contributions: [{ id: uid('c'), name: n, amountPaise, createdAt: Date.now() }, ...s.sponsor.contributions].slice(0, 20),
  };
  return ok({ ...s, sponsor }, `Thank you! ${formatPaise(amountPaise)} added to the sponsor pool (demo – no real payment).`, meals);
}

export function redeemSponsored(s: AppState, offerId: string): Out<Order> {
  const offer = sponsoredOffers.find((o) => o.id === offerId);
  if (!offer) return fail(s, 'That sponsored meal does not exist.');
  if (sponsoredAvailable(s) < 1) return fail(s, 'No sponsored meals available right now. Check back after new sponsors contribute.');
  const now = Date.now();
  const today = s.orders.filter((o) => o.type === 'sponsored' && !o.id.startsWith('o_seed') && sameDay(o.createdAt, now)).length;
  if (today >= MAX_SPONSORED_PER_DAY) return fail(s, `Daily limit reached: ${MAX_SPONSORED_PER_DAY} sponsored meals per student per day.`);
  const order: Order = {
    id: uid('o'), type: 'sponsored', title: 'Sponsored meal',
    lines: [{ name: offer.name, qty: 1, pricePaise: 0 }],
    totalPaise: 0, savingsPaise: SPONSOR_MEAL_PAISE, createdAt: now, readyAt: now, pickupBy: now + 180 * MIN,
    code: `FB-${rand(6)}`, note: `Collect from ${offer.partner}`,
  };
  const sponsor = { ...s.sponsor, fundsPaise: s.sponsor.fundsPaise - SPONSOR_MEAL_PAISE, mealsRedeemed: s.sponsor.mealsRedeemed + 1 };
  return ok({ ...s, sponsor, orders: [order, ...s.orders] }, `${offer.name} redeemed! Show your code at ${offer.partner}.`, order);
}

// ---------------- community tokens ----------------
export function sponsorTokens(s: AppState, donor: string, message: string, count: number): Out<Token[]> {
  if (!Number.isInteger(count) || count < 1 || count > 5) return fail(s, 'Choose between 1 and 5 tokens.');
  if (message.length > 80) return fail(s, 'Message must be 80 characters or fewer.');
  const d = donor.trim().slice(0, 24) || 'Anonymous';
  const tokens: Token[] = Array.from({ length: count }, () => ({
    id: uid('t'), code: `TKN-${rand(4)}`, donor: d, message: message.trim(), valuePaise: TOKEN_VALUE_PAISE, status: 'Available', createdAt: Date.now(),
  }));
  return ok({ ...s, tokens: [...tokens, ...s.tokens] }, `${count} community token${count > 1 ? 's' : ''} sponsored (demo – no real payment). Thank you!`, tokens);
}

export function redeemToken(s: AppState, tokenId: string): Out<Order> {
  const t = s.tokens.find((x) => x.id === tokenId);
  if (!t) return fail(s, 'Token not found.');
  if (t.status === 'Redeemed') return fail(s, `Token ${t.code} has already been redeemed and cannot be used again.`);
  const now = Date.now();
  const who = s.user?.name ?? 'Student';
  const order: Order = {
    id: uid('o'), type: 'token', title: 'Community token meal',
    lines: [{ name: `Community meal token ${t.code} (worth ${formatPaise(t.valuePaise)})`, qty: 1, pricePaise: 0 }],
    totalPaise: 0, savingsPaise: t.valuePaise, createdAt: now, readyAt: now, pickupBy: now + 180 * MIN,
    code: `FB-${rand(6)}`, note: `Donated by ${t.donor}. Redeem at any partner counter.`,
  };
  const tokens = s.tokens.map((x) => (x.id === tokenId ? { ...x, status: 'Redeemed' as const, redeemedAt: now, redeemedBy: who } : x));
  return ok({ ...s, tokens, orders: [order, ...s.orders] }, `Token ${t.code} redeemed. Enjoy your meal!`, order);
}

// ---------------- group orders ----------------
const FRIENDS = ['Riya', 'Kabir', 'Meera', 'Dev', 'Sana', 'Vihaan', 'Anaya', 'Rohan'];

export function createGroup(s: AppState, groupName: string): Out<string> {
  if (!s.user) return fail(s, 'Enter demo mode first.');
  const name = groupName.trim();
  if (name.length < 3) return fail(s, 'Give your group a name (at least 3 characters).');
  if (name.length > 40) return fail(s, 'Group name must be 40 characters or fewer.');
  let code = `FB-${rand(4)}`;
  while (s.groups.some((g) => g.code === code)) code = `FB-${rand(4)}`;
  const g: Group = { code, name, host: s.user.name, status: 'open', createdAt: Date.now(), members: [{ name: s.user.name, isHost: true, items: [] }] };
  return ok({ ...s, groups: [g, ...s.groups] }, `Group created! Share code ${code} with friends.`, code);
}

export function joinGroup(s: AppState, codeIn: string, memberName: string): Out<string> {
  const code = codeIn.trim().toUpperCase();
  if (!code) return fail(s, 'Enter a group code.');
  const g = s.groups.find((x) => x.code === code);
  if (!g) return fail(s, `No group found with code ${code}. Check the code and try again.`);
  if (g.status === 'placed') return fail(s, 'This group order has already been placed.');
  const name = memberName.trim();
  if (name.length < 2) return fail(s, 'Enter your name (at least 2 characters).');
  if (name.length > 24) return fail(s, 'Name must be 24 characters or fewer.');
  if (g.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) return fail(s, `"${name}" is already in this group. Use a different name or pick them in "Adding items as".`);
  if (g.members.length >= 8) return fail(s, 'This group is full (8 members max).');
  const groups = s.groups.map((x) => (x.code === code ? { ...x, members: [...x.members, { name, isHost: false, items: [] }] } : x));
  return ok({ ...s, groups }, `${name} joined ${g.name}.`, code);
}

export function addDemoFriend(s: AppState, code: string): Out {
  const g = s.groups.find((x) => x.code === code);
  if (!g) return fail(s, 'Group not found.');
  const name = FRIENDS.map((f) => `${f} (demo)`).find((f) => !g.members.some((m) => m.name === f));
  if (!name) return fail(s, 'No more demo friends available.');
  const r = joinGroup(s, code, name);
  if (!r.result.ok) return { state: r.state, result: r.result };
  return ok(r.state, `${name} joined the group.`);
}

export function setGroupItem(s: AppState, code: string, memberName: string, mealId: string, qty: number): Out {
  const g = s.groups.find((x) => x.code === code);
  if (!g) return fail(s, 'Group not found.');
  if (g.status === 'placed') return fail(s, 'This group order is already placed.');
  const mem = g.members.find((m) => m.name === memberName);
  if (!mem) return fail(s, 'Member not found.');
  const meal = s.meals.find((m) => m.id === mealId);
  if (!meal) return fail(s, 'Meal not found.');
  if (qty > 0) {
    if (isExpired(meal, Date.now())) return fail(s, `Pickup window for ${meal.name} has closed.`);
    if (qty > MAX_PER_MEAL) return fail(s, `Limit is ${MAX_PER_MEAL} per person per meal.`);
    if (qty > meal.qty) return fail(s, `Only ${meal.qty} of ${meal.name} left.`);
  }
  const items = qty <= 0 ? mem.items.filter((i) => i.mealId !== mealId) : mem.items.some((i) => i.mealId === mealId) ? mem.items.map((i) => (i.mealId === mealId ? { ...i, qty } : i)) : [...mem.items, { mealId, qty }];
  const groups = s.groups.map((x) => (x.code === code ? { ...x, members: x.members.map((m) => (m.name === memberName ? { ...m, items } : m)) } : x));
  return ok({ ...s, groups }, qty > 0 ? `${meal.name} updated for ${memberName}.` : `${meal.name} removed.`);
}

export function groupLines(g: Group): CartLine[] {
  const map = new Map<string, number>();
  g.members.forEach((m) => m.items.forEach((i) => map.set(i.mealId, (map.get(i.mealId) ?? 0) + i.qty)));
  return [...map].map(([mealId, qty]) => ({ mealId, qty }));
}

export function placeGroupOrder(s: AppState, code: string, actingAs: string): Out<Order> {
  const g = s.groups.find((x) => x.code === code);
  if (!g) return fail(s, 'Group not found.');
  if (g.status === 'placed') return fail(s, 'This group order is already placed.');
  if (actingAs !== g.host) return fail(s, `Only the host (${g.host}) can place the order. Switch "Adding items as" to the host.`);
  const lines = groupLines(g);
  const checked = checkLines(s.meals, lines, Date.now());
  if ('error' in checked) return fail(s, checked.error);
  const order = makeOrder('group', `Group order · ${g.name}`, checked, `Group ${g.code} · ${g.members.length} member${g.members.length > 1 ? 's' : ''}`);
  const groups = s.groups.map((x) => (x.code === code ? { ...x, status: 'placed' as const, orderId: order.id } : x));
  return ok({ ...s, meals: decrementStock(s.meals, lines), groups, orders: [order, ...s.orders] }, 'Group order placed (demo – no real payment).', order);
}

// ---------------- misc ----------------
export function setBudget(s: AppState, paise: number | null): Out {
  if (paise === null) return fail(s, 'Enter a valid budget in rupees, e.g. 150.');
  if (paise < 1000) return fail(s, 'Budget must be at least ₹10.');
  if (paise > 500_000) return fail(s, 'Budget must be ₹5,000 or less.');
  return ok({ ...s, budgetPaise: paise }, 'Budget updated.');
}

export function refreshStaleMeals(s: AppState, now = Date.now()): AppState {
  const stale = now - s.seededAt > 3 * 60 * MIN || s.meals.every((m) => isExpired(m, now));
  return stale ? { ...s, meals: freshMeals(now), seededAt: now, cart: [] } : s;
}

export { DEMO_GROUP_CODE };
