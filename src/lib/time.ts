import { useEffect, useState } from 'react';

export const MIN = 60_000;

export function fmtTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function fmtDateTime(ms: number): string {
  return new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
}

export function fmtRelative(ms: number, now: number): string {
  const diff = Math.round((ms - now) / MIN);
  if (diff <= 0) return 'now';
  if (diff < 60) return `${diff} min`;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function sameDay(a: number, b: number): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

/** Pickup slots of 15 minutes between max(now, readyAt) and pickupBy (max 4). */
export function pickupSlots(readyAt: number, pickupBy: number, now: number): { start: number; end: number; label: string }[] {
  const slots: { start: number; end: number; label: string }[] = [];
  let start = Math.max(now, readyAt);
  start = Math.ceil(start / (5 * MIN)) * 5 * MIN;
  while (start < pickupBy && slots.length < 4) {
    const end = Math.min(start + 15 * MIN, pickupBy);
    slots.push({ start, end, label: `${fmtTime(start)} – ${fmtTime(end)}` });
    start = end;
  }
  return slots;
}
