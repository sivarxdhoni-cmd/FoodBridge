import type { AppState, Meal, Order, Token } from '../lib/types';
import { MIN } from '../lib/time';

export const STATE_VERSION = 1;
export const SPONSOR_MEAL_PAISE = 6000; // each sponsored meal is worth up to ₹60
export const TOKEN_VALUE_PAISE = 5000; // each community token is worth ₹50
export const MAX_PER_MEAL = 3; // fairness cap per student per meal
export const MAX_SPONSORED_PER_DAY = 3;
export const DEMO_GROUP_CODE = 'FB-DEMO';

const U = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=70`;

interface MealDef extends Omit<Meal, 'preparedAt' | 'readyAt' | 'pickupBy'> {
  prepAgo: number;
  readyIn: number;
  pickupIn: number;
}

const defs: MealDef[] = [
  { id: 'm1', name: 'Paneer Butter Masala Thali', vendor: 'Spice Garden Kitchen', vendorType: 'Restaurant', area: 'North Campus Gate', category: 'North Indian', diet: 'veg', emoji: '🍛', image: U('photo-1565557623262-b51c2513a641'), description: 'Paneer butter masala, dal, 2 rotis, rice and salad.', originalPaise: 18000, pricePaise: 7900, qty: 8, storage: 'hot', consumeWithinHrs: 2, prepAgo: 40, readyIn: 0, pickupIn: 75 },
  { id: 'm2', name: 'Masala Dosa Combo', vendor: 'Dosa Junction', vendorType: 'Restaurant', area: 'Library Road', category: 'South Indian', diet: 'veg', emoji: '🥞', image: U('photo-1589302168068-964664d93dc0'), description: 'Crisp masala dosa with sambar and two chutneys.', originalPaise: 12000, pricePaise: 5500, qty: 12, storage: 'hot', consumeWithinHrs: 2, prepAgo: 25, readyIn: 0, pickupIn: 50 },
  { id: 'm3', name: 'Chicken Kathi Roll (2 pcs)', vendor: 'Roll Republic', vendorType: 'Restaurant', area: 'Food Street', category: 'Rolls & Wraps', diet: 'non-veg', emoji: '🌯', image: U('photo-1626700051175-6818013e1d4f'), description: 'Juicy chicken tikka wrapped in a flaky paratha.', originalPaise: 16000, pricePaise: 7000, qty: 6, storage: 'hot', consumeWithinHrs: 2, prepAgo: 20, readyIn: 10, pickupIn: 60 },
  { id: 'm4', name: 'Veg Hakka Noodles Bowl', vendor: 'Wok & Wonder', vendorType: 'Restaurant', area: 'Food Street', category: 'Rice & Bowls', diet: 'veg', emoji: '🍜', image: U('photo-1585032226651-759b368d7246'), description: 'Wok-tossed noodles with crunchy veggies.', originalPaise: 14000, pricePaise: 6000, qty: 9, storage: 'hot', consumeWithinHrs: 2, prepAgo: 30, readyIn: 0, pickupIn: 40 },
  { id: 'm5', name: 'Dal Rice Box', vendor: 'Sunrise Hostel Mess', vendorType: 'Hostel Mess', area: 'Block A, Boys Hostel', category: 'Rice & Bowls', diet: 'veg', emoji: '🍚', image: U('photo-1512621776951-a57141f2eefd'), description: 'Yellow dal tadka, steamed rice, pickle and papad.', originalPaise: 8000, pricePaise: 3500, qty: 20, storage: 'hot', consumeWithinHrs: 3, prepAgo: 35, readyIn: 20, pickupIn: 90 },
  { id: 'm6', name: 'Chicken Biryani (Half)', vendor: "Nawab's Dum House", vendorType: 'Restaurant', area: 'Market Square', category: 'Rice & Bowls', diet: 'non-veg', emoji: '🍗', image: U('photo-1633945274405-b6c8069047b0'), description: 'Dum-cooked biryani with raita and salan.', originalPaise: 22000, pricePaise: 9900, qty: 5, storage: 'hot', consumeWithinHrs: 2, prepAgo: 45, readyIn: 0, pickupIn: 45 },
  { id: 'm7', name: 'Chole Bhature', vendor: 'Punjabi Tadka', vendorType: 'Restaurant', area: 'Market Square', category: 'North Indian', diet: 'veg', emoji: '🫓', image: U('photo-1626082927389-6cd097cdc6ec'), description: 'Spicy chole with two fluffy bhature and onions.', originalPaise: 13000, pricePaise: 5900, qty: 7, storage: 'hot', consumeWithinHrs: 2, prepAgo: 15, readyIn: 30, pickupIn: 80 },
  { id: 'm8', name: 'Idli Vada Sambar Set', vendor: 'Dosa Junction', vendorType: 'Restaurant', area: 'Library Road', category: 'South Indian', diet: 'veg', emoji: '🥣', image: U('photo-1601050690597-df0568f70950'), description: '2 idlis, 1 vada, sambar and coconut chutney.', originalPaise: 9000, pricePaise: 3900, qty: 10, storage: 'hot', consumeWithinHrs: 2, prepAgo: 10, readyIn: 15, pickupIn: 70 },
  { id: 'm9', name: 'Samosa Chaat Plate', vendor: 'Chai & Chaat Corner', vendorType: 'Restaurant', area: 'Canteen Lane', category: 'Snacks', diet: 'veg', emoji: '🥟', image: U('photo-1606471191009-63994c53433b'), description: 'Crushed samosas with chutneys, curd and sev.', originalPaise: 7000, pricePaise: 3000, qty: 14, storage: 'hot', consumeWithinHrs: 1, prepAgo: 15, readyIn: 0, pickupIn: 35 },
  { id: 'm10', name: 'Egg Fried Rice Bowl', vendor: 'Wok & Wonder', vendorType: 'Restaurant', area: 'Food Street', category: 'Rice & Bowls', diet: 'non-veg', emoji: '🍳', image: U('photo-1603133872878-684f208fb84b'), description: 'Egg fried rice with spring onion and chilli sauce.', originalPaise: 15000, pricePaise: 6500, qty: 6, storage: 'hot', consumeWithinHrs: 2, prepAgo: 5, readyIn: 45, pickupIn: 100 },
  { id: 'm11', name: 'Gulab Jamun Cup (2 pcs)', vendor: 'Mithai Mahal', vendorType: 'Restaurant', area: 'Market Square', category: 'Desserts', diet: 'veg', emoji: '🍮', image: U('photo-1666190092159-3171cf0fbb12'), description: 'Soft gulab jamuns in warm sugar syrup.', originalPaise: 6000, pricePaise: 2500, qty: 15, storage: 'ambient', consumeWithinHrs: 4, prepAgo: 50, readyIn: 0, pickupIn: 120 },
  { id: 'm12', name: 'Veg Wrap + Fries', vendor: 'Roll Republic', vendorType: 'Restaurant', area: 'Food Street', category: 'Rolls & Wraps', diet: 'veg', emoji: '🌮', image: U('photo-1626700051175-6818013e1d4f'), description: 'Paneer-veg wrap served with salted fries.', originalPaise: 12000, pricePaise: 5000, qty: 8, storage: 'hot', consumeWithinHrs: 2, prepAgo: 10, readyIn: 35, pickupIn: 70 },
  { id: 'm13', name: 'Rajma Chawal Box', vendor: 'Lakeview Hostel Mess', vendorType: 'Hostel Mess', area: 'Block C, Girls Hostel', category: 'North Indian', diet: 'veg', emoji: '🥘', image: U('photo-1596797038530-2c107229654b'), description: 'Home-style rajma with steamed rice and salad.', originalPaise: 9000, pricePaise: 4000, qty: 18, storage: 'hot', consumeWithinHrs: 3, prepAgo: 20, readyIn: 25, pickupIn: 95 },
  { id: 'm14', name: 'Fruit Custard Bowl', vendor: 'Mithai Mahal', vendorType: 'Restaurant', area: 'Market Square', category: 'Desserts', diet: 'veg', emoji: '🍨', image: U('photo-1488477181946-6428a0291777'), description: 'Chilled custard with seasonal fruit.', originalPaise: 8000, pricePaise: 3200, qty: 6, storage: 'cold', consumeWithinHrs: 3, prepAgo: 30, readyIn: 10, pickupIn: 60 },
];

export function freshMeals(now = Date.now()): Meal[] {
  return defs.map(({ prepAgo, readyIn, pickupIn, ...m }) => ({
    ...m,
    preparedAt: now - prepAgo * MIN,
    readyAt: now + readyIn * MIN,
    pickupBy: now + pickupIn * MIN,
  }));
}

export interface SponsoredOffer { id: string; name: string; partner: string; emoji: string; image: string; description: string }
export const sponsoredOffers: SponsoredOffer[] = [
  { id: 'so1', name: 'Sponsored Veg Thali', partner: 'Sunrise Hostel Mess', emoji: '🍛', image: U('photo-1565557623262-b51c2513a641'), description: 'Dal, sabzi, 3 rotis, rice and salad.' },
  { id: 'so2', name: 'Sponsored Dosa Plate', partner: 'Dosa Junction', emoji: '🥞', image: U('photo-1589302168068-964664d93dc0'), description: 'Masala dosa with sambar and chutney.' },
  { id: 'so3', name: 'Sponsored Rajma Chawal', partner: 'Lakeview Hostel Mess', emoji: '🥘', image: U('photo-1596797038530-2c107229654b'), description: 'Rajma, rice and a seasonal side.' },
  { id: 'so4', name: 'Sponsored Poha & Chai', partner: 'Chai & Chaat Corner', emoji: '🍵', image: U('photo-1606471191009-63994c53433b'), description: 'Hot poha with a cup of masala chai.' },
];

function seedTokens(now: number): Token[] {
  const base: [string, string, string, 'Available' | 'Redeemed', string?][] = [
    ['TKN-7K2M', 'Ishita (demo)', 'Good luck with exams!', 'Available'],
    ['TKN-9PQ4', 'Anonymous', 'Pay it forward 🌱', 'Available'],
    ['TKN-3XD8', 'Batch of 2019', 'Eat well, study well.', 'Available'],
    ['TKN-5WR6', 'Kabir (demo)', '', 'Available'],
    ['TKN-2HB9', 'Anonymous', 'You got this!', 'Available'],
    ['TKN-8NC3', 'Meera (demo)', 'From one student to another', 'Available'],
    ['TKN-4TF7', 'Anonymous', '', 'Redeemed', 'Student (demo)'],
    ['TKN-6VJ2', 'Dev (demo)', 'Enjoy!', 'Redeemed', 'Student (demo)'],
    ['TKN-1ZG5', 'Anonymous', '', 'Redeemed', 'Student (demo)'],
  ];
  return base.map(([code, donor, message, status, by], i) => ({
    id: `t_seed_${i}`,
    code,
    donor,
    message,
    valuePaise: TOKEN_VALUE_PAISE,
    status,
    createdAt: now - (i + 1) * 3 * 60 * MIN,
    ...(status === 'Redeemed' ? { redeemedAt: now - (i + 1) * 60 * MIN, redeemedBy: by } : {}),
  }));
}

function seedOrders(now: number): Order[] {
  return [
    { id: 'o_seed_2', type: 'surplus', title: 'Surplus order', lines: [{ name: 'Masala Dosa Combo', qty: 1, pricePaise: 5500 }, { name: 'Gulab Jamun Cup (2 pcs)', qty: 1, pricePaise: 2500 }], totalPaise: 8000, savingsPaise: 10000, createdAt: now - 26 * 60 * MIN, readyAt: now - 26 * 60 * MIN, pickupBy: now - 24 * 60 * MIN, code: 'FB-8KQ2LM', note: 'Past demo order' },
    { id: 'o_seed_1', type: 'sponsored', title: 'Sponsored meal', lines: [{ name: 'Sponsored Veg Thali', qty: 1, pricePaise: 0 }], totalPaise: 0, savingsPaise: SPONSOR_MEAL_PAISE, createdAt: now - 50 * 60 * MIN, readyAt: now - 50 * 60 * MIN, pickupBy: now - 47 * 60 * MIN, code: 'FB-3TR9XZ', note: 'Past demo order' },
  ];
}

export function initialState(now = Date.now()): AppState {
  const orders = seedOrders(now);
  return {
    version: STATE_VERSION,
    user: null,
    seededAt: now,
    meals: freshMeals(now),
    cart: [],
    orders,
    sponsor: {
      fundsPaise: 120000,
      totalContributedPaise: 300000,
      mealsRedeemed: 30,
      contributions: [
        { id: 'c1', name: 'Anika R. (demo)', amountPaise: 150000, createdAt: now - 72 * 60 * MIN },
        { id: 'c2', name: "Alumni Batch '09 (demo)", amountPaise: 100000, createdAt: now - 48 * 60 * MIN },
        { id: 'c3', name: 'Anonymous', amountPaise: 50000, createdAt: now - 20 * 60 * MIN },
      ],
    },
    tokens: seedTokens(now),
    groups: [
      {
        code: DEMO_GROUP_CODE,
        name: 'Hostel Block B dinner (demo)',
        host: 'Riya (demo)',
        status: 'open',
        createdAt: now - 10 * MIN,
        members: [{ name: 'Riya (demo)', isHost: true, items: [{ mealId: 'm5', qty: 1 }] }],
      },
    ],
    budgetPaise: 15000,
  };
}

// ---------- CostLens illustrative price list (NOT real Swiggy or restaurant prices) ----------
export interface CatalogItem { id: string; name: string; emoji: string; pricePaise: number }
export const catalog: CatalogItem[] = [
  { id: 'c_thali', name: 'Veg Thali', emoji: '🍛', pricePaise: 14000 },
  { id: 'c_proll', name: 'Paneer Roll', emoji: '🌯', pricePaise: 11000 },
  { id: 'c_croll', name: 'Chicken Roll', emoji: '🌯', pricePaise: 13000 },
  { id: 'c_vbir', name: 'Veg Biryani', emoji: '🍚', pricePaise: 15000 },
  { id: 'c_cbir', name: 'Chicken Biryani', emoji: '🍗', pricePaise: 21000 },
  { id: 'c_dosa', name: 'Masala Dosa', emoji: '🥞', pricePaise: 9000 },
  { id: 'c_idli', name: 'Idli Vada Set', emoji: '🥣', pricePaise: 7000 },
  { id: 'c_sam', name: 'Samosa (2 pcs)', emoji: '🥟', pricePaise: 4000 },
  { id: 'c_chai', name: 'Masala Chai', emoji: '🍵', pricePaise: 2000 },
  { id: 'c_coffee', name: 'Cold Coffee', emoji: '🥤', pricePaise: 8000 },
  { id: 'c_gj', name: 'Gulab Jamun (2 pcs)', emoji: '🍮', pricePaise: 5000 },
  { id: 'c_fr', name: 'Veg Fried Rice', emoji: '🍜', pricePaise: 12000 },
  { id: 'c_burger', name: 'Veg Burger', emoji: '🍔', pricePaise: 9900 },
  { id: 'c_fries', name: 'French Fries', emoji: '🍟', pricePaise: 7000 },
  { id: 'c_water', name: 'Water Bottle', emoji: '💧', pricePaise: 2000 },
];

export interface BasketItem { name: string; qty: number; pricePaise: number }
export interface Basket { id: string; name: string; emoji: string; blurb: string; items: BasketItem[]; feesPaise: number; feesLabel: string; surplus?: boolean }

const c = (id: string) => catalog.find((x) => x.id === id)!;
const bi = (id: string, qty: number): BasketItem => ({ name: c(id).name, qty, pricePaise: c(id).pricePaise });

export const baskets: Basket[] = [
  { id: 'b1', name: 'Campus Classic', emoji: '🍛', blurb: 'A proper meal with chai.', items: [bi('c_thali', 1), bi('c_chai', 1)], feesPaise: 3000, feesLabel: 'Illustrative delivery + packaging' },
  { id: 'b2', name: 'South Indian Saver', emoji: '🥞', blurb: 'Light, filling and quick.', items: [bi('c_dosa', 1), bi('c_idli', 1), bi('c_chai', 1)], feesPaise: 2500, feesLabel: 'Illustrative delivery + packaging' },
  { id: 'b3', name: 'Roll & Sip', emoji: '🌯', blurb: 'Grab-and-go study snack.', items: [bi('c_croll', 1), bi('c_fries', 1), bi('c_coffee', 1)], feesPaise: 3500, feesLabel: 'Illustrative delivery + packaging' },
  { id: 'b4', name: 'Biryani Night for Two', emoji: '🍗', blurb: 'Share it with a roommate.', items: [bi('c_cbir', 2), bi('c_gj', 1), bi('c_water', 2)], feesPaise: 4000, feesLabel: 'Illustrative delivery + packaging' },
  { id: 'b5', name: 'Snack Attack', emoji: '🥟', blurb: 'Evening cravings, covered.', items: [bi('c_sam', 2), bi('c_chai', 2), bi('c_burger', 1)], feesPaise: 2500, feesLabel: 'Illustrative delivery + packaging' },
  { id: 'b6', name: 'FoodBridge Surplus Pickup', emoji: '🌱', blurb: 'Fresh surplus meals, collected by you.', surplus: true, items: [{ name: 'Paneer Butter Masala Thali (surplus)', qty: 1, pricePaise: 7900 }, { name: 'Gulab Jamun Cup (surplus)', qty: 1, pricePaise: 2500 }, { name: 'Dal Rice Box (surplus)', qty: 1, pricePaise: 3500 }], feesPaise: 0, feesLabel: 'Self pickup – no delivery fee' },
];
