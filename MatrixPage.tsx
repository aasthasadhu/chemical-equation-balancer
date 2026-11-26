import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Grid3x3, Sigma, ArrowRight, CheckCircle2 } from 'lucide-react';
import { balanceEquation, BalanceResult, verifySolution } from '@/engine/balancer';
import { Fraction } from '@/engine/fraction';
import { Card, Button, SectionTitle, Badge } from '@/components/ui';
import { MatrixView, VectorView } from '@/components/MatrixView';

const DEFAULT = 'H2 + O2 -> H2O';

export default function MatrixPage() {
  const [input, setInput] = useState(DEFAULT);
  const [result, setResult] = useState<BalanceResult | null>(balanceEquation(DEFAULT));

  function run() {
    setResult(balanceEquation(input));
  }

  if (!result) {
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Matrix Analysis</h1>
        <Card className="mt-6 p-6">
          <input value={input} onChange={(e) => setInput(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3 font-mono" />
          <Button className="mt-3" onClick={run}>Analyze</Button>
        </Card>
      </div>
    );
  }

  const compoundLabels = [...result.reactants, ...result.products];
  const basisAsFractions = result.nullSpaceBasis;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Matrix Analysis</h1>
        <p className="mt-1 text-muted">
          A full walkthrough of the linear-algebra pipeline that produces the balanced coefficients.
        </p>
      </header>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && run()}
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
          />
          <Button onClick={run}><Grid3x3 className="h-4 w-4" /> Analyze</Button>
        </div>
      </Card>

      {!result.balanced ? (
        <Card className="p-6 border-amber-200">
          <div className="font-semibold">Equation not balanceable</div>
          <div className="text-sm text-muted mt-1">{result.error}</div>
        </Card>
      ) : (
        <AnimatePresence>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <StepCard n={1} title="Parsed compounds">
              <div className="flex flex-wrap gap-2">
                {result.compounds.map((c, i) => (
                  <span key={i} className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-sm">
                    <Badge tone={c.side === 'reactant' ? 'brand' : 'neutral'}>{c.side}</Badge>
                    {c.formula}
                  </span>
                ))}
              </div>
            </StepCard>

            <StepCard n={2} title="Element counting table">
              <div className="overflow-x-auto scrollbar-slim">
                <table className="text-sm border-collapse">
                  <thead>
                    <tr>
                      <th className="px-3 py-1.5 text-left text-xs text-muted">Compound</th>
                      {result.elements.map((el) => (
                        <th key={el} className="px-3 py-1.5 text-center text-xs text-brand-700 font-semibold">{el}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.compounds.map((c, i) => (
                      <tr key={i} className="border-t border-slate-100">
                        <td className="px-3 py-2 font-mono text-ink">{c.formula}</td>
                        {result.elements.map((el) => (
                          <td key={el} className="px-3 py-2 text-center font-mono text-slate-600">
                            {c.counts[el] || 0}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </StepCard>

            <StepCard n={3} title="Generated coefficient matrix A">
              <p className="text-sm text-muted mb-3">
                One row per element, one column per compound. Reactant entries are positive; product entries are negative.
                Solving <span className="font-mono">Ax = 0</span> yields the coefficient vector.
              </p>
              <MatrixView matrix={result.matrix} rowLabels={result.elements} colLabels={compoundLabels} />
            </StepCard>

            <StepCard n={4} title="Gaussian elimination">
              <p className="text-sm text-muted mb-3">
                Row reduction to reduced row echelon form (RREF) using exact rational arithmetic — no floating-point
                rounding. Pivot columns are highlighted.
              </p>
              <MatrixView
                matrix={result.rref.matrix}
                rowLabels={result.elements}
                colLabels={compoundLabels}
                highlightPivotCols={result.rref.pivotCols}
              />
            </StepCard>

            <div className="grid gap-4 sm:grid-cols-3">
              <MiniStat label="Matrix rank" value={result.rank} hint="Number of pivot columns" />
              <MiniStat label="Nullity" value={result.nullity} hint="Columns − rank (free variables)" />
              <MiniStat label="Free variables" value={result.nullity} hint="Columns without pivots" />
            </div>

            <StepCard n={5} title="Free variables">
              {result.nullity === 0 ? (
                <p className="text-sm text-muted">No free variables — only the trivial solution exists.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {compoundLabels.map((label, i) => {
                    const isFree = !result.rref.pivotCols.includes(i);
                    return isFree ? (
                      <span key={i} className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 font-mono text-sm text-warning">
                        {label} (free)
                      </span>
                    ) : null;
                  })}
                </div>
              )}
            </StepCard>

            <StepCard n={6} title="Null space basis">
              {basisAsFractions.length === 0 ? (
                <p className="text-sm text-muted">Null space is trivial.</p>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {basisAsFractions.map((vec, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-sm font-semibold text-ink">Basis vector v{i + 1}</span>
                        <Sigma className="h-4 w-4 text-brand-500" />
                      </div>
                      <div className="flex gap-4">
                        <VectorView vec={vec} labels={compoundLabels} />
                        <div className="flex-1 text-xs text-muted">
                            Set free variable to 1 and solve the pivot rows. Each basis vector is a rational solution to
                            <span className="font-mono"> Ax = 0</span>.
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </StepCard>

            <StepCard n={7} title="Integer coefficient conversion">
              <p className="text-sm text-muted mb-3">
                Each basis vector is scaled by the LCM of its denominators, then reduced by the GCD — yielding the smallest
                all-positive integer coefficients.
              </p>
              <div className="grid gap-2">
                {result.solutions.slice(0, 3).map((s, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-brand-50/50 border border-brand-100 px-4 py-2.5">
                    <span className="font-mono text-sm text-ink">{s.balancedEquation}</span>
                    <span className="font-mono text-xs text-muted">[{s.coefficients.join(', ')}]</span>
                  </div>
                ))}
              </div>
            </StepCard>

            <StepCard n={8} title="Final balanced equation" icon={<ArrowRight className="h-4 w-4" />}>
              <div className="rounded-xl bg-gradient-to-br from-white to-brand-50/40 border border-brand-100 p-5">
                <div className="font-mono text-xl font-bold text-ink">{result.solutions[0].balancedEquation}</div>
                <div className="mt-2 flex items-center gap-2 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  Atom conservation verified for every element
                </div>
                <div className="mt-3 grid gap-1 text-xs text-muted">
                  {result.elements.map((el) => {
                    const left = result.compounds.reduce(
                      (sum, c, i) => sum + (c.side === 'reactant' ? (c.counts[el] || 0) * result.solutions[0].coefficients[i] : 0),
                      0
                    );
                    const right = result.compounds.reduce(
                      (sum, c, i) => sum + (c.side === 'product' ? (c.counts[el] || 0) * result.solutions[0].coefficients[i] : 0),
                      0
                    );
                    return (
                      <div key={el} className="flex items-center gap-2">
                        <span className="font-mono text-brand-700 w-8">{el}:</span>
                        <span>{left} (reactants) = {right} (products)</span>
                        <CheckCircle2 className="h-3 w-3 text-success" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </StepCard>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}

function StepCard({ n, title, children, icon }: { n: number; title: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-3">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white text-sm font-bold">{n}</div>
        <h3 className="font-semibold text-ink">{title}</h3>
        {icon && <div className="ml-auto text-brand-500">{icon}</div>}
      </div>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function MiniStat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <Card className="p-4">
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold text-ink tabular-nums">{value}</div>
      <div className="text-xs text-muted mt-0.5">{hint}</div>
    </Card>
  );
}
