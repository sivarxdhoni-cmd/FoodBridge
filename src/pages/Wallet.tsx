import { useMemo, useState } from 'react';
import { Check, Coins, Heart } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatPaise } from '../lib/money';
import { TOKEN_VALUE_PAISE } from '../data/seed';
import { fmtDateTime } from '../lib/time';
import type { Order } from '../lib/types';
import { Badge, EmptyState, Field, Modal, PageHeader, QtyStepper, StatCard, useNotify } from '../components/ui';
import { OrderSummary } from './Orders';

export default function Wallet() {
  const { state, actions } = useStore();
  const notify = useNotify();
  const [donor, setDonor] = useState('');
  const [msg, setMsg] = useState('');
  const [count, setCount] = useState(1);
  const [filter, setFilter] = useState<'All' | 'Available' | 'Redeemed'>('All');
  const [voucher, setVoucher] = useState<Order | null>(null);
  const [err, setErr] = useState('');

  const available = state.tokens.filter((t) => t.status === 'Available').length;
  const redeemed = state.tokens.length - available;
  const list = useMemo(() => state.tokens.filter((t) => filter === 'All' || t.status === filter), [state.tokens, filter]);

  const sponsor = (e: React.FormEvent) => {
    e.preventDefault();
    const r = actions.sponsorTokens(donor, msg, count);
    setErr(r.ok ? '' : r.message);
    notify(r);
    if (r.ok) { setMsg(''); setCount(1); }
  };

  const redeem = (id: string) => {
    const r = actions.redeemToken(id);
    notify(r);
    if (r.ok && r.data) setVoucher(r.data);
  };

  return (
    <>
      <PageHeader title="Community Food Wallet" subtitle={`Pay it forward: sponsor a ${formatPaise(TOKEN_VALUE_PAISE)} meal token. Any student can redeem a token once.`} />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <StatCard icon={<Coins className="h-5 w-5" />} label="Available" value={available} tone="green" />
        <StatCard icon={<Check className="h-5 w-5" />} label="Redeemed" value={redeemed} tone="purple" />
        <StatCard icon={<Heart className="h-5 w-5" />} label="Total tokens" value={state.tokens.length} tone="orange" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <form onSubmit={sponsor} className="card h-fit space-y-3 p-5" noValidate>
          <h2 className="font-display text-lg font-bold">Sponsor a token</h2>
          <Field label="Your name (optional)"><input className="input" value={donor} maxLength={24} onChange={(e) => setDonor(e.target.value)} placeholder="Anonymous" /></Field>
          <Field label="Kind message (optional)" error={err} hint={`${msg.length}/80`}><input className="input" value={msg} maxLength={80} onChange={(e) => { setMsg(e.target.value); setErr(''); }} placeholder="Good luck with exams!" /></Field>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Tokens</span>
            <QtyStepper value={count} min={1} max={5} onChange={setCount} />
          </div>
          <div className="rounded-xl bg-brand-50 p-3 text-center text-sm">Demo total <b className="text-brand-700">{formatPaise(count * TOKEN_VALUE_PAISE)}</b></div>
          <button className="btn-primary w-full py-3" type="submit"><Heart className="h-4 w-4" /> Sponsor (demo)</button>
          <p className="text-center text-xs text-stone-400">Simulated – no money is charged.</p>
        </form>

        <section>
          <div className="mb-3 flex gap-2" role="group" aria-label="Token filter">
            {(['All', 'Available', 'Redeemed'] as const).map((f) => <button key={f} className={`chip ${filter === f ? 'chip-active' : ''}`} onClick={() => setFilter(f)} aria-pressed={filter === f}>{f}</button>)}
          </div>
          {list.length === 0 ? (
            <EmptyState emoji="🪙" title="No tokens here" text="Sponsor a token to get the community started." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {list.map((t) => {
                const used = t.status === 'Redeemed';
                return (
                  <div key={t.id} className={`card relative overflow-hidden p-4 ${used ? 'bg-stone-50' : ''}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className={`font-display text-lg font-extrabold tracking-wider ${used ? 'text-stone-400 line-through' : 'text-brand-600'}`}>{t.code}</div>
                        <div className="text-xs text-stone-500">From {t.donor}</div>
                      </div>
                      <Badge tone={used ? 'stone' : 'green'}>{t.status}</Badge>
                    </div>
                    <div className="mt-2 text-sm font-semibold">{formatPaise(t.valuePaise)} meal</div>
                    {t.message && <p className="mt-1 text-xs italic text-stone-500">“{t.message}”</p>}
                    <p className="mt-1 text-[11px] text-stone-400">{used && t.redeemedAt ? `Redeemed ${fmtDateTime(t.redeemedAt)}${t.redeemedBy ? ` by ${t.redeemedBy}` : ''}` : `Sponsored ${fmtDateTime(t.createdAt)}`}</p>
                    <button className="btn-green mt-3 w-full !py-2" disabled={used} onClick={() => redeem(t.id)}>{used ? 'Already redeemed' : 'Redeem this token'}</button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Modal open={!!voucher} onClose={() => setVoucher(null)} title="Token redeemed 🪙">
        {voucher && <><p className="mb-3 text-sm text-stone-600">Show this code at a partner counter. This token can't be used again.</p><OrderSummary order={voucher} /></>}
      </Modal>
    </>
  );
}
