import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calculator, Grid3x3, History, Atom, Layers, TrendingUp, FlaskConical } from 'lucide-react';
import { Card, StatCard, Button, Badge } from '@/components/ui';
import { getDashboardStats, DashboardStats, ReactionRow } from '@/lib/db';
import { navigate } from '@/lib/router';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardStats().then((s) => {
      setStats(s);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card"
      >
        <div className="absolute inset-0 bg-grid opacity-60" />
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-100/50 blur-3xl" />
        <div className="relative p-8 md:p-10">
          <Badge tone="brand">Linear Algebra Engine</Badge>
          <h1 className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-ink">
            Chemical Equation Balancer
          </h1>
          <p className="mt-3 max-w-2xl text-muted">
            Balance chemical equations using Linear Algebra, Matrix Operations, and Null Space Computation.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => navigate('balancer')}>
              <Calculator className="h-4 w-4" /> Balance New Equation
            </Button>
            <Button variant="outline" onClick={() => navigate('matrix')}>
              <Grid3x3 className="h-4 w-4" /> View Matrix Analysis
            </Button>
            <Button variant="ghost" onClick={() => navigate('history')}>
              <History className="h-4 w-4" /> View History
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Reactions balanced" value={loading ? '—' : stats?.totalReactions ?? 0} icon={<TrendingUp className="h-4 w-4" />} delay={0.05} />
        <StatCard label="Unique elements" value={loading ? '—' : stats?.uniqueElements ?? 0} icon={<Atom className="h-4 w-4" />} delay={0.1} />
        <StatCard label="Multi-solution" value={loading ? '—' : stats?.multipleSolutionCount ?? 0} hint="Reactions with nullity > 1" icon={<Layers className="h-4 w-4" />} delay={0.15} />
        <StatCard label="Successful saves" value={loading ? '—' : stats?.totalReactions ?? 0} icon={<FlaskConical className="h-4 w-4" />} delay={0.2} />
      </div>

      {/* Recent */}
      <Card className="p-6" delay={0.1}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-ink">Recent calculations</h2>
          <button onClick={() => navigate('history')} className="text-sm text-brand-600 hover:text-brand-700 font-medium">
            View all →
          </button>
        </div>
        {loading ? (
          <div className="mt-4 space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : stats && stats.recent.length > 0 ? (
          <div className="mt-4 space-y-2">
            {stats.recent.map((r: ReactionRow) => (
              <button
                key={r.id}
                onClick={() => navigate('history')}
                className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3 text-left hover:border-brand-200 hover:bg-brand-50/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-mono text-sm text-ink truncate">{r.balanced_equation}</div>
                  <div className="text-xs text-muted mt-0.5">
                    {new Date(r.created_at).toLocaleString()} · rank {r.rank} · nullity {r.nullity}
                  </div>
                </div>
                {r.has_multiple_solutions && <Badge tone="warning">multi</Badge>}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
            <FlaskConical className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-muted">No reactions saved yet. Balance an equation to get started.</p>
            <Button className="mt-4" onClick={() => navigate('balancer')}>
              <Calculator className="h-4 w-4" /> Balance New Equation
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
