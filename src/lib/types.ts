export type Category = 'North Indian' | 'South Indian' | 'Rolls & Wraps' | 'Rice & Bowls' | 'Snacks' | 'Desserts';
export type Diet = 'veg' | 'non-veg';
export type Storage = 'hot' | 'cold' | 'ambient';

export interface Meal {
  id: string;
  name: string;
  vendor: string;
  vendorType: 'Restaurant' | 'Hostel Mess';
  area: string;
  category: Category;
  diet: Diet;
  emoji: string;
  image: string;
  description: string;
  originalPaise: number;
  pricePaise: number;
  qty: number; // remaining
  preparedAt: number; // epoch ms
  readyAt: number; // epoch ms – earliest pickup
  pickupBy: number; // epoch ms – pickup deadline
  storage: Storage;
  consumeWithinHrs: number;
}

export interface CartLine {
  mealId: string;
  qty: number;
  slotLabel?: string;
}

export type OrderType = 'surplus' | 'sponsored' | 'token' | 'group';

export interface OrderLine {
  name: string;
  qty: number;
  pricePaise: number; // unit price actually paid
  slotLabel?: string;
}

export interface Order {
  id: string;
  type: OrderType;
  title: string;
  lines: OrderLine[];
  totalPaise: number;
  savingsPaise: number;
  createdAt: number;
  readyAt: number;
  pickupBy: number;
  code: string;
  note?: string;
}

export interface Contribution {
  id: string;
  name: string;
  amountPaise: number;
  createdAt: number;
}

export interface SponsorPool {
  fundsPaise: number; // unspent
  totalContributedPaise: number;
  mealsRedeemed: number;
  contributions: Contribution[];
}

export interface Token {
  id: string;
  code: string;
  donor: string;
  message: string;
  valuePaise: number;
  status: 'Available' | 'Redeemed';
  createdAt: number;
  redeemedAt?: number;
  redeemedBy?: string;
}

export interface GroupMember {
  name: string;
  isHost: boolean;
  items: CartLine[];
}

export interface Group {
  code: string;
  name: string;
  host: string;
  members: GroupMember[];
  status: 'open' | 'placed';
  createdAt: number;
  orderId?: string;
}

export interface AppState {
  version: number;
  user: { name: string } | null;
  seededAt: number;
  meals: Meal[];
  cart: CartLine[];
  orders: Order[];
  sponsor: SponsorPool;
  tokens: Token[];
  groups: Group[];
  budgetPaise: number;
}

export type Result<T = undefined> =
  | { ok: true; message: string; data?: T }
  | { ok: false; message: string };

export interface Out<T = undefined> {
  state: AppState;
  result: Result<T>;
}
