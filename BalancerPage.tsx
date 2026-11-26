import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calculator, Sparkles, Trash2, CheckCircle2, AlertTriangle, Copy, Layers } from 'lucide-react';
import { balanceEquation, verifySolution, BalanceResult } from '@/engine/balancer';
import { Card, Button, SectionTitle, Badge } from '@/components/ui';
import { MatrixView } from '@/components/MatrixView';
import { saveReaction } from '@/lib/db';
import { navigate } from '@/lib/router';

const SAMPLES = [
  'C3H8 + O2 -> CO2 + H2O',
  'H2 + O2 -> H2O',
  'Fe + O2 -> Fe2O3',
  'Ca(OH)2 + HCl -> CaCl2 + H2O',
  'Al2(SO4)3 + NaOH -> Al(OH)3 + Na2SO4',
  'K4[Fe(CN)6] + H2O + H2SO4 -> K2SO4 + FeSO4 + (NH4)2SO4 + CO',
  'C + O2 -> CO + CO2',
  'Cu + HNO3 -> Cu(NO3)2 + NO + NO2 + H2O',
];

export default function BalancerPage() {
  const [input, setInput] = useState('C3H8 + O2 -> CO2 + H2O');
  const [result, setResult] = useState<BalanceResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);

  function run() {
    setLoading(true);
    setSaved(false);
    // small delay for animation
    setTimeout(() => {
      const r = balanceEquation(input);
      setResult(r);
      setLoading(false);
    }, 120);
  }

  async function save() {
    if (!result || !result.balanced) return;
    const id = await saveReaction(result);
    if (id) setSaved(true);
  }

  function copySolution(idx: number) {
    if (!result) return;
    navigator.clipboard?.writeText(result.solutions[idx].balancedEquation);
    setCopied(idx);
    setTimeout(() => setCopied(null), 1200);
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Equation Balancer</h1>
        <p className="mt-1 text-muted">
          Enter a chemical equation. The parser handles parentheses, nested brackets, and hydrates — then solves the
          homogeneous system with Gaussian elimination over exact rational arithmetic.
        </p>
      </header>

      <Card className="p-6">
        <SectionTitle
          title="Input"
          subtitle="Use + between compounds and -> for the reaction arrow."
          icon={<Calculator className="h-4 w-4" />}
        />
        <div className="mt-4 flex flex-col gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && run()}
            placeholder="e.g. C3H8 + O2 -> CO2 + H2O"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-base text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={run} disabled={loading || !input.trim()}>
              <Sparkles className="h-4 w-4" />
              {loading ? 'Balancing…' : 'Balance Equation'}
            </Button>
            <Button variant="outline" onClick={() => { setInput(''); setResult(null); setSaved(false); }}>
              <Trash2 className="h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-medium text-muted mb-2">Sample equations</div>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button
                key={s}
                onClick={() => { setInput(s); setResult(null); setSaved(false); }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {result.error || !result.balanced ? (
              <Card className="p-6 border-amber-200">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 text-warning" />
                  <div>
                    <div className="font-semibold text-ink">Could not balance</div>
                    <div className="text-sm text-muted mt-0.5">{result.error}</div>
                    {result.nullity > 0 && (
                      <div className="text-xs text-muted mt-2">
                        Matrix rank {result.rank} · nullity {result.nullity} — the null space exists but produced no
                        all-positive integer scaling.
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ) : (
              <>
                <Card className="p-6 bg-gradient-to-br from-white to-brand-50/40">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wider text-muted">Balanced equation</div>
                      <div className="mt-2 font-mono text-2xl font-bold text-ink tracking-tight">
                        {result.solutions[0].balancedEquation}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="success">
                        <CheckCircle2 className="mr-1 h-3 w-3" /> Verified
                      </Badge>
                      <Badge tone="brand">Rank {result.rank}</Badge>
                      <Badge tone={result.nullity > 1 ? 'warning' : 'neutral'}>Nullity {result.nullity}</Badge>
                      {result.solutions.length > 1 && <Badge tone="warning">{result.solutions.length} solutions</Badge>}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="outline" onClick={save} disabled={saved}>
                      {saved ? 'Saved to history' : 'Save to history'}
                    </Button>
                    <Button variant="ghost" onClick={() => navigate('matrix')}>
                      View full matrix analysis →
                    </Button>
                  </div>
                </Card>

                {result.solutions.length > 1 && (
                  <Card className="p-6" delay={0.05}>
                    <SectionTitle
                      title="Multiple valid balancings"
                      subtitle={`The null space has dimension ${result.nullity}. Each row below is a distinct, verified positive-integer solution.`}
                      icon={<Layers className="h-4 w-4" />}
                    />
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {result.solutions.map((s, i) => {
                        const ok = verifySolution(result.compounds, result.elements, s.coefficients);
                        return (
                          <div
                            key={i}
                            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
                          >
                            <div>
                              <div className="font-mono text-sm font-semibold text-ink">{s.balancedEquation}</div>
                              <div className="mt-1 text-xs text-muted">
                                Coefficients: [{s.coefficients.join(', ')}] {ok && '· verified'}
                              </div>
                            </div>
                            <button
                              onClick={() => copySolution(i)}
                              className="rounded-lg p-2 text-muted hover:bg-white hover:text-brand-600"
                              title="Copy"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {copied !== null && <div className="mt-2 text-xs text-success">Copied solution {copied + 1}.</div>}
                  </Card>
                )}

                <Card className="p-6" delay={0.1}>
                  <SectionTitle title="Coefficient matrix A" subtitle="Rows: elements · Columns: compounds (reactants positive, products negative)" />
                  <div className="mt-4">
                    <MatrixView
                      matrix={result.matrix}
                      rowLabels={result.elements}
                      colLabels={[...result.reactants, ...result.products]}
                    />
                  </div>
                </Card>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
