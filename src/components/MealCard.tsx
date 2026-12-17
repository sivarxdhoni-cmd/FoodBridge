import { Clock, Flame, MapPin, ShieldCheck, ShoppingBag, Snowflake, Store } from 'lucide-react';
import type { Meal } from '../lib/types';
import { discountPercent, formatPaise } from '../lib/money';
import { fmtRelative, fmtTime, pickupSlots, useNow } from '../lib/time';
import { foodSafetyNote, isExpired } from '../lib/actions';
import { useStore } from '../lib/store';
import { Badge, MealImage, useNotify } from './ui';
import { useState } from 'react';

function qtyTone(q: number) {
  return q <= 3 ? 'text-red-600' : q <= 6 ? 'text-brand-600' : 'text-leaf-600';
}

export function MealCard({ meal, showSlots = false }: { meal: Meal; showSlots?: boolean }) {
  const { state, actions } = useStore();
  const notify = useNotify();
  const now = useNow();
  const [slot, setSlot] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const expired = isExpired(meal, now);
  const soldOut = meal.qty <= 0;
  const inCart = state.cart.find((l) => l.mealId === meal.id)?.qty ?? 0;
  const ready = meal.readyAt <= now;
  const slots = showSlots ? pickupSlots(meal.readyAt, meal.pickupBy, now) : [];
  const disabled = expired || soldOut;

  return (
    <article className={`card flex flex-col overflow-hidden ${disabled ? 'opacity-70' : ''}`}>
      <div className="relative">
        <MealImage src={meal.image} emoji={meal.emoji} alt={meal.name} className="h-40 w-full" />
        <div className="absolute left-2 top-2 flex gap-1">
          <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">{discountPercent(meal.originalPaise, meal.pricePaise)}% OFF</span>
          <span className={`flex h-5 w-5 items-center justify-center rounded-sm border-2 bg-white ${meal.diet === 'veg' ? 'border-leaf-600' : 'border-red-600'}`} title={meal.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}>
            <span className={`h-2.5 w-2.5 rounded-full ${meal.diet === 'veg' ? 'bg-leaf-600' : 'bg-red-600'}`} />
          </span>
        </div>
        {(expired || soldOut) && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-bold text-white">{soldOut ? 'Sold out' : 'Pickup closed'}</div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <h3 className="font-display font-semibold leading-snug text-stone-900">{meal.name}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-500">
            <Store className="h-3 w-3" /> {meal.vendor}
            <Badge tone={meal.vendorType === 'Hostel Mess' ? 'purple' : 'stone'}>{meal.vendorType}</Badge>
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-400"><MapPin className="h-3 w-3" /> {meal.area}</p>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="font-display text-xl font-bold text-stone-900">{formatPaise(meal.pricePaise)}</span>
          <span className="text-sm text-stone-400 line-through">{formatPaise(meal.originalPaise)}</span>
          <span className={`ml-auto text-xs font-bold ${qtyTone(meal.qty)}`}>{soldOut ? 'Sold out' : `${meal.qty} left`}</span>
        </div>

        <div className="space-y-1 rounded-xl bg-stone-50 p-2.5 text-xs text-stone-600">
          <p className="flex items-center gap-1.5">
            {meal.storage === 'cold' ? <Snowflake className="h-3.5 w-3.5 text-sky-500" /> : <Flame className="h-3.5 w-3.5 text-brand-500" />}
            Prepared at <b>{fmtTime(meal.preparedAt)}</b>
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-stone-500" />
            {expired ? 'Pickup window closed' : <>{ready ? 'Ready now' : <>Ready at <b>{fmtTime(meal.readyAt)}</b></>} · Pickup by <b>{fmtTime(meal.pickupBy)}</b> ({fmtRelative(meal.pickupBy, now)} left)</>}
          </p>
          <button className="flex items-center gap-1.5 text-left text-leaf-700 hover:underline" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            <ShieldCheck className="h-3.5 w-3.5" /> Food-safety info {open ? '▴' : '▾'}
          </button>
          {open && <p className="pop leading-relaxed text-stone-500">{foodSafetyNote(meal)} Freshly prepared today – not previously served food.</p>}
        </div>

        {showSlots && !disabled && (
          <div>
            <p className="mb-1 text-xs font-semibold text-stone-600">Pickup slots <span className="font-normal text-stone-400">(stock shared across slots)</span></p>
            <div className="flex flex-wrap gap-1.5">
              {slots.map((s) => (
                <button key={s.start} onClick={() => setSlot(s.label)} className={`chip ${slot === s.label ? 'chip-active' : ''}`} aria-pressed={slot === s.label}>{s.label}</button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto pt-1">
          <button
            className="btn-primary w-full"
            disabled={disabled}
            onClick={() => notify(actions.addToCart(meal.id, 1, slot ?? slots[0]?.label))}
          >
            <ShoppingBag className="h-4 w-4" />
            {inCart > 0 ? `Add another (${inCart} in cart)` : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
