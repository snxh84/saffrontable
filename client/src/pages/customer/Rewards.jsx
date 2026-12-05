import { Gift, Star, TrendingUp, CalendarCheck, ShoppingBag, Sparkles, Crown, Check, Copy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { inr, timeAgo, formatDate } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';

const TIERS = [{ name: 'Bronze', min: 0 }, { name: 'Silver', min: 500 }, { name: 'Gold', min: 1500 }, { name: 'Platinum', min: 3000 }];

export default function Rewards() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch('/loyalty');
  const points = data?.points ?? 0;
  const txns = data?.transactions || [];

  const tier = [...TIERS].reverse().find((t) => points >= t.min) || TIERS[0];
  const next = TIERS[TIERS.findIndex((t) => t.name === tier.name) + 1];
  const progress = next ? Math.min(100, Math.round(((points - tier.min) / (next.min - tier.min)) * 100)) : 100;

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold text-fg">Rewards</h1><p className="text-sm text-muted">Earn 5 points for every ₹100 · 1 point = ₹1.</p></div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={3} /> : (
        <>
          {/* hero */}
          <div className="relative overflow-hidden rounded-3xl bg-gold-gradient p-7 text-ink shadow-gold">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em]"><Crown size={14} /> {tier.name} member</p>
                <p className="mt-2 font-display text-4xl font-bold">{points.toLocaleString('en-IN')}<span className="ml-2 text-lg font-normal">points</span></p>
                <p className="mt-1 text-sm opacity-75">Worth {inr(points)} off your next order</p>
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ink/12"><Gift size={30} /></div>
            </div>
            {next && (
              <div className="mt-6">
                <div className="mb-1.5 flex justify-between text-xs font-semibold"><span>{tier.name}</span><span>{next.name} · {next.min.toLocaleString('en-IN')} pts</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-ink/15"><div className="h-full rounded-full bg-ink transition-all" style={{ width: `${progress}%` }} /></div>
                <p className="mt-1.5 text-xs opacity-75">{next.min - points} pts to {next.name}</p>
              </div>
            )}
          </div>

          {/* how it works */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[{ icon: ShoppingBag, t: 'Earn', b: '5 pts per ₹100 spent' }, { icon: Sparkles, t: 'Bonus', b: 'Birthday + anniversary double points' }, { icon: Check, t: 'Redeem', b: 'Apply at checkout' }].map((x) => (
              <div key={x.t} className="card p-5 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-saffron/10 text-saffron"><x.icon size={19} /></span><p className="mt-3 font-display font-bold text-fg">{x.t}</p><p className="mt-1 text-xs text-muted">{x.b}</p></div>
            ))}
          </div>

          {/* ledger */}
          <section className="card p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-fg">Transaction ledger</h2>
            {txns.length === 0 ? <EmptyState icon={TrendingUp} title="No activity yet" subtitle="Points appear after your first order." className="py-10" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-muted"><th className="py-2">Date</th><th>Reason</th><th>Type</th><th className="text-right">Points</th><th className="text-right">Balance</th></tr></thead>
                  <tbody>
                    {txns.map((t, i) => (
                      <tr key={i} className="border-b border-line/60 last:border-0">
                        <td className="py-2.5 text-muted">{formatDate(t.at)}</td>
                        <td className="text-fg">{t.reason}</td>
                        <td><span className={`badge capitalize ${t.type === 'earn' || t.type === 'bonus' ? 'bg-leaf/12 text-leaf' : 'bg-chili/12 text-chili'}`}>{t.type}</span></td>
                        <td className={`text-right font-bold ${t.points > 0 ? 'text-leaf' : 'text-chili'}`}>{t.points > 0 ? '+' : ''}{t.points}</td>
                        <td className="text-right text-muted">{t.balanceAfter}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div><p className="font-bold text-fg">Ready to redeem?</p><p className="text-sm text-muted">Apply your points at checkout on any order.</p></div>
            <Link to="/menu" className="btn-gold btn-sm">Order now <CalendarCheck size={13} /></Link>
          </div>
        </>
      )}
    </div>
  );
}
