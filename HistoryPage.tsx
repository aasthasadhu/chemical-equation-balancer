import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { History, Trash2, Calculator, Layers, X, CheckCircle2 } from 'lucide-react';
import { Card, Button, SectionTitle, Badge } from '@/components/ui';
import { listReactions, deleteReaction, getReaction, ReactionRow } from '@/lib/db';
import { navigate } from '@/lib/router';
import { Fraction } from '@/engine/fraction';
import { MatrixView } from '@/components/MatrixView';

export default function HistoryPage() {
  const [rows, setRows] = useState<ReactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ReactionRow | null>(null);

  async function refresh() {
    setLoading(true);
    const r = await listReactions(100);
    setRows(r);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function del(id: string) {
    const ok = await deleteReaction(id);
    if (ok) {
      setRows((prev) => prev.filter((r) => r.id !== id));
      if (selected?.id === id) setSelected(null);
    }
  }

  async function open(id: string) {
    const r = await getReaction(id);
    setSelected(r);
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reaction History</h1>
          <p className="mt-1 text-muted">Every successfully balanced reaction saved to the database.</p>
        </div>
        <Button onClick={() => navigate('balancer')}>
          <Calculator className="h-4 w-4" /> New
        </Button>
      </header>

      <Card className="p-2">
        {loading ? (
          <div className="p-6 space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <History className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-muted">No saved reactions yet.</p>
            <Button className="mt-4" onClick={() => navigate('balancer')}>
              <Calculator className="h-4 w-4" /> Balance your first equation
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/60">
                <button onClick={() => open(r.id)} className="min-w-0 flex-1 text-left">
                  <div className="font-mono text-sm text-ink truncate">{r.balanced_equation}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                    <span>{new Date(r.created_at).toLocaleString()}</span>
                    <Badge tone="neutral">rank {r.rank}</Badge>
                    <Badge tone={r.nullity > 1 ? 'warning' : 'neutral'}>nullity {r.nullity}</Badge>
                    {r.has_multiple_solutions && <Badge tone="warning">multi</Badge>}
                  </div>
                </button>
                <button
                  onClick={() => del(r.id)}
                  className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-danger"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <AnimatePresence>
        {selected && <DetailDrawer row={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}

function DetailDrawer({ row, onClose }: { row: ReactionRow; onClose: () => void }) {
  const compoundLabels = [...row.reactants, ...row.products];
  const matrix = (row.matrix as [number, number][][]).map((r) => r.map(([n, d]) => new Fraction(BigInt(n), BigInt(d))));
  const basis = (row.null_space_basis as [number, number][][]).map((vec) =>
    vec.map(([n, d]) => new Fraction(BigInt(n), BigInt(d)))
  );
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ x: 24, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 24, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full overflow-y-auto scrollbar-slim bg-white shadow-2xl p-6"
      >
        <div className="flex items-start justify-between">
          <SectionTitle title="Reaction details" icon={<Layers className="h-4 w-4" />} />
          <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted">Input</div>
            <div className="mt-1 font-mono text-sm text-slate-600">{row.input_equation}</div>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-white to-brand-50/40 border border-brand-100 p-4">
            <div className="text-xs uppercase tracking-wider text-muted">Balanced</div>
            <div className="mt-1 font-mono text-lg font-bold text-ink">{row.balanced_equation}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone="brand">Rank {row.rank}</Badge>
              <Badge tone={row.nullity > 1 ? 'warning' : 'neutral'}>Nullity {row.nullity}</Badge>
              <Badge tone="success"><CheckCircle2 className="mr-1 h-3 w-3" />Verified</Badge>
            </div>
          </div>

          {row.solutions && row.solutions.length > 1 && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted mb-2">All solutions ({row.solutions.length})</div>
              <div className="space-y-1.5">
                {row.solutions.map((s, i) => (
                  <div key={i} className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-ink">
                    {s.balancedEquation}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-xs uppercase tracking-wider text-muted mb-2">Coefficient matrix A</div>
            <div className="rounded-xl border border-slate-100 p-3">
              <MatrixView matrix={matrix} rowLabels={row.elements} colLabels={compoundLabels} />
            </div>
          </div>

          {basis.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted mb-2">Null space basis</div>
              <div className="grid gap-3">
                {basis.map((vec, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 font-mono text-xs">
                    v{i + 1}: [
                    {vec.map((f, j) => (f.den === 1n ? f.num.toString() : `${f.num}/${f.den}`)).join(', ')}
                    ]
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
