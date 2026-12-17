import { useEffect, useState } from 'react';
import { ArrowLeft, Copy, PartyPopper, UserPlus, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatPaise, sumBy } from '../lib/money';
import { useNow } from '../lib/time';
import { groupLines, isLive } from '../lib/actions';
import { DEMO_GROUP_CODE, MAX_PER_MEAL } from '../data/seed';
import type { Group, Order } from '../lib/types';
import { Badge, EmptyState, Field, MealImage, Modal, PageHeader, QtyStepper, SafetyNotice, Spinner, useNotify } from '../components/ui';
import { OrderSummary } from './Orders';

export default function GroupOrder() {
  const { state } = useStore();
  const [active, setActive] = useState<{ code: string; as?: string } | null>(null);
  const group = state.groups.find((g) => g.code === active?.code);

  if (group) {
    // Default to the signed-in demo user if they are a member, otherwise to the host.
    const me = state.user?.name;
    const initial = active?.as ?? (group.members.some((m) => m.name === me) ? me : undefined);
    return <Room key={group.code} group={group} initialActingAs={initial ?? group.host} onBack={() => setActive(null)} />;
  }
  return <Lobby onOpen={(code, as) => setActive({ code, as })} />;
}

function Lobby({ onOpen }: { onOpen: (code: string, as?: string) => void }) {
  const { state, actions } = useStore();
  const notify = useNotify();
  const [gname, setGname] = useState('');
  const [code, setCode] = useState('');
  const [jname, setJname] = useState(state.user?.name ?? '');
  const [e1, setE1] = useState('');
  const [e2, setE2] = useState('');

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const r = actions.createGroup(gname);
    setE1(r.ok ? '' : r.message);
    if (r.ok && r.data) { notify(r); setGname(''); onOpen(r.data); } else notify(r);
  };
  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const r = actions.joinGroup(code, jname);
    setE2(r.ok ? '' : r.message);
    notify(r);
    if (r.ok && r.data) { setCode(''); onOpen(r.data, jname.trim()); }
  };

  return (
    <>
      <PageHeader title="Group Order" subtitle="Order together: create a group, share the code, and everyone adds what they want. The host places one combined order." />
      <div className="grid gap-5 md:grid-cols-2">
        <form onSubmit={create} className="card space-y-3 p-5" noValidate>
          <h2 className="font-display text-lg font-bold">Create a group</h2>
          <Field label="Group name" error={e1}><input className="input" value={gname} maxLength={40} onChange={(e) => { setGname(e.target.value); setE1(''); }} placeholder="e.g. Hostel B dinner squad" /></Field>
          <button className="btn-primary w-full" type="submit"><Users className="h-4 w-4" /> Create &amp; get code</button>
        </form>
        <form onSubmit={join} className="card space-y-3 p-5" noValidate>
          <h2 className="font-display text-lg font-bold">Join with a code</h2>
          <Field label="Group code" hint={`Try the demo group: ${DEMO_GROUP_CODE}`}><input className="input uppercase" value={code} maxLength={8} onChange={(e) => { setCode(e.target.value); setE2(''); }} placeholder="FB-XXXX" /></Field>
          <Field label="Your name" error={e2}><input className="input" value={jname} maxLength={24} onChange={(e) => { setJname(e.target.value); setE2(''); }} /></Field>
          <button className="btn-secondary w-full" type="submit"><UserPlus className="h-4 w-4" /> Join group</button>
        </form>
      </div>

      <h2 className="mb-3 mt-8 font-display text-lg font-bold">Groups on this device</h2>
      {state.groups.length === 0 ? (
        <EmptyState emoji="👥" title="No groups yet" text="Create one above to get a shareable code." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {state.groups.map((g) => (
            <button key={g.code} onClick={() => onOpen(g.code)} className="card p-4 text-left transition hover:ring-brand-300">
              <div className="flex items-center justify-between"><span className="font-display font-bold tracking-wider text-brand-600">{g.code}</span><Badge tone={g.status === 'open' ? 'green' : 'stone'}>{g.status === 'open' ? 'Open' : 'Placed'}</Badge></div>
              <p className="mt-1 font-semibold">{g.name}</p>
              <p className="text-xs text-stone-500">Host {g.host} · {g.members.length} member{g.members.length > 1 ? 's' : ''}</p>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Room({ group, initialActingAs, onBack }: { group: Group; initialActingAs: string; onBack: () => void }) {
  const { state, actions } = useStore();
  const notify = useNotify();
  const now = useNow();
  const [actingAs, setActingAs] = useState(initialActingAs);
  const [jn, setJn] = useState('');
  const [jerr, setJerr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const [perr, setPerr] = useState('');

  useEffect(() => {
    if (!group.members.some((m) => m.name === actingAs)) setActingAs(group.host);
  }, [group.members, group.host, actingAs]);

  const placed = group.status === 'placed';
  const me = group.members.find((m) => m.name === actingAs) ?? group.members[0];
  const meals = state.meals.filter((m) => isLive(m, now));
  const lines = groupLines(group);
  const rows = lines.flatMap((l) => { const m = state.meals.find((x) => x.id === l.mealId); return m ? [{ l, m }] : []; });
  const total = sumBy(rows, (r) => r.m.pricePaise * r.l.qty);
  const memberTotal = (mem: Group['members'][number]) => sumBy(mem.items, (i) => (state.meals.find((m) => m.id === i.mealId)?.pricePaise ?? 0) * i.qty);
  const placedOrder = state.orders.find((o) => o.id === group.orderId);

  const copy = async () => {
    try { await navigator.clipboard.writeText(group.code); notify({ ok: true, message: `Code ${group.code} copied.` }); }
    catch { notify({ ok: true, message: `Share this code: ${group.code}` }); }
  };

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const r = actions.joinGroup(group.code, jn);
    setJerr(r.ok ? '' : r.message);
    if (r.ok) { setJn(''); setActingAs(jn.trim()); }
    notify(r);
  };

  const place = () => {
    setPerr('');
    setBusy(true);
    setTimeout(() => {
      const r = actions.placeGroupOrder(group.code, actingAs);
      setBusy(false);
      if (r.ok && r.data) { setDone(r.data); notify(r); } else { setPerr(r.message); notify(r); }
    }, 900);
  };

  return (
    <>
      <button className="mb-3 flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-stone-800" onClick={onBack}><ArrowLeft className="h-4 w-4" /> All groups</button>
      <PageHeader title={group.name} subtitle={`Hosted by ${group.host} · ${group.members.length}/8 members`} action={
        <button className="btn-secondary" onClick={copy}><span className="font-display font-extrabold tracking-wider text-brand-600">{group.code}</span><Copy className="h-4 w-4" /></button>
      } />

      {placed ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-leaf-50 p-4 font-semibold text-leaf-700"><PartyPopper className="h-5 w-5" /> This group order has been placed (demo).</div>
          {placedOrder && <OrderSummary order={placedOrder} />}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <section>
            <div className="card mb-4 flex flex-wrap items-center gap-3 p-3">
              <label className="flex items-center gap-2 text-sm font-semibold">Adding items as
                <select className="input !w-auto" value={actingAs} onChange={(e) => setActingAs(e.target.value)} aria-label="Adding items as">
                  {group.members.map((m) => <option key={m.name} value={m.name}>{m.name}{m.isHost ? ' (host)' : ''}</option>)}
                </select>
              </label>
              <button className="btn-secondary !py-2" onClick={() => notify(actions.addDemoFriend(group.code))}><UserPlus className="h-4 w-4" /> Add demo friend</button>
            </div>
            <form onSubmit={join} className="card mb-4 flex flex-wrap items-end gap-2 p-3" noValidate>
              <div className="min-w-[180px] flex-1"><Field label="A friend joins with the code" error={jerr}><input className="input" placeholder="Friend's name" value={jn} maxLength={24} onChange={(e) => { setJn(e.target.value); setJerr(''); }} /></Field></div>
              <button className="btn-secondary" type="submit">Join</button>
            </form>

            <h2 className="mb-2 font-display font-bold">Pick meals for {me?.name}</h2>
            <div className="space-y-2">
              {meals.map((m) => {
                const qty = me?.items.find((i) => i.mealId === m.id)?.qty ?? 0;
                return (
                  <div key={m.id} className="card flex items-center gap-3 p-2.5">
                    <MealImage src={m.image} emoji={m.emoji} alt={m.name} className="h-14 w-14 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{m.name}</p>
                      <p className="text-xs text-stone-500">{formatPaise(m.pricePaise)} · {m.qty} left</p>
                    </div>
                    <QtyStepper size="sm" value={qty} min={0} max={Math.min(MAX_PER_MEAL, m.qty)} onChange={(v) => { const r = actions.setGroupItem(group.code, actingAs, m.id, v); if (!r.ok) notify(r); }} />
                  </div>
                );
              })}
            </div>
          </section>

          <aside className="card h-fit space-y-3 p-4 lg:sticky lg:top-20">
            <h2 className="font-display text-lg font-bold">Combined basket</h2>
            {rows.length === 0 ? <p className="rounded-xl bg-stone-50 p-4 text-center text-sm text-stone-500">No items yet. Everyone can add meals.</p> : (
              <ul className="space-y-1 text-sm">
                {rows.map(({ l, m }) => <li key={m.id} className="flex justify-between gap-2"><span>{l.qty}× {m.name}</span><span className="tabular-nums">{formatPaise(m.pricePaise * l.qty)}</span></li>)}
              </ul>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-bold"><span>Group total (demo)</span><span className="tabular-nums">{formatPaise(total)}</span></div>
            <div>
              <p className="mb-1 text-xs font-semibold text-stone-500">Per member</p>
              <ul className="space-y-1 text-xs">
                {group.members.map((mem) => <li key={mem.name} className="flex justify-between"><span>{mem.name}{mem.isHost ? ' (host)' : ''} <span className="text-stone-400">· {sumBy(mem.items, (i) => i.qty)} item(s)</span></span><span className="tabular-nums font-semibold">{formatPaise(memberTotal(mem))}</span></li>)}
              </ul>
            </div>
            <SafetyNotice compact />
            {perr && <p className="rounded-lg bg-red-50 p-2 text-xs font-medium text-red-700" role="alert">{perr}</p>}
            <button className="btn-primary w-full py-3" disabled={busy || rows.length === 0} onClick={place}>
              {busy ? <><Spinner /> Placing…</> : `Place group order · ${formatPaise(total)}`}
            </button>
            <p className="text-center text-xs text-stone-400">Only the host can place the order. Simulated – no payment.</p>
          </aside>
        </div>
      )}

      <Modal open={!!done} onClose={() => setDone(null)} title="Group order placed 🎉">
        {done && <OrderSummary order={done} />}
      </Modal>
    </>
  );
}
