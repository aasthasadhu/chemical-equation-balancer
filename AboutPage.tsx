import { motion } from 'framer-motion';
import { Info, GitBranch, Sigma, Database, Layers, FunctionSquare } from 'lucide-react';
import { Card, SectionTitle, Badge } from '@/components/ui';

export default function AboutPage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">About the Project</h1>
        <p className="mt-1 text-muted">How this Chemical Equation Balancer turns a chemical equation into integer coefficients with linear algebra.</p>
      </header>

      <Card className="p-8">
        <SectionTitle title="The idea" icon={<Info className="h-4 w-4" />} />
        <p className="mt-3 text-slate-700 leading-relaxed">
          Balancing a chemical equation is a homogeneous linear problem. For every element, the total atom count on the
          reactant side must equal the total on the product side. If we build a matrix whose rows are elements and whose
          columns are compounds — with reactant counts positive and product counts negative — then a valid set of
          coefficients is exactly a vector in the <strong>null space</strong> of that matrix. This balancer computes that
          null space from scratch and converts the rational result into the smallest positive integers.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6" delay={0.05}>
          <SectionTitle title="Linear algebra pipeline" icon={<Sigma className="h-4 w-4" />} />
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            <Step n={1} text="Parse each compound with a stack-based parser that handles ( ), [ ], and nested groups." />
            <Step n={2} text="Count atoms per compound using a hash map of element → count." />
            <Step n={3} text="Build matrix A: rows = elements, columns = compounds; reactants positive, products negative." />
            <Step n={4} text="Reduce A to RREF with Gauss-Jordan elimination over exact rational fractions." />
            <Step n={5} text="Identify pivot columns → rank. The remaining columns are free variables → nullity." />
            <Step n={6} text="For each free variable, set it to 1 and solve the pivot rows → null-space basis vectors." />
            <Step n={7} text="Scale each basis vector by the LCM of denominators, then divide by the GCD → smallest integers." />
            <Step n={8} text="Verify atom conservation for every element before displaying." />
          </ol>
        </Card>

        <Card className="p-6" delay={0.1}>
          <SectionTitle title="Multiple solutions" icon={<Layers className="h-4 w-4" />} />
          <p className="mt-3 text-sm text-slate-700 leading-relaxed">
            When the null space has dimension greater than 1, infinitely many rational solutions exist. The balancer shows
            the complete basis and explores positive integer combinations — for example,
            <span className="font-mono"> C + O2 -&gt; CO + CO2</span> has nullity 2 and yields a family of valid
            balancings such as <span className="font-mono">2C + O2 -&gt; 2CO</span> and
            <span className="font-mono"> 2CO + O2 -&gt; 2CO2</span>, each independently verified.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="brand">Nullity 1</Badge>
            <Badge tone="warning">Nullity 2+</Badge>
            <Badge tone="success">Atom-conserved</Badge>
          </div>
        </Card>

        <Card className="p-6" delay={0.15}>
          <SectionTitle title="Exact arithmetic" icon={<FunctionSquare className="h-4 w-4" />} />
          <p className="mt-3 text-sm text-slate-700 leading-relaxed">
            Coefficients are computed with a <code className="font-mono text-xs bg-slate-100 px-1 rounded">Fraction</code>
            class using BigInt numerator and denominator. The RREF algorithm only ever adds, subtracts, multiplies, and
            divides exact rationals — so there is no floating-point rounding to correct at the end. Integer scaling uses
            LCM (denominators) and GCD (final reduction).
          </p>
        </Card>

        <Card className="p-6" delay={0.2}>
          <SectionTitle title="Technology stack" icon={<GitBranch className="h-4 w-4" />} />
          <ul className="mt-4 space-y-2 text-sm text-slate-700">
            <li><strong>Frontend:</strong> React, TypeScript, Tailwind CSS, Framer Motion, Lucide icons</li>
            <li><strong>Math engine:</strong> Custom TypeScript — Fraction, Gaussian elimination, null space</li>
            <li><strong>Database:</strong> Supabase PostgreSQL (reactions, compounds, balanced_results)</li>
            <li><strong>Build:</strong> Vite</li>
          </ul>
        </Card>
      </div>

      <Card className="p-6" delay={0.25}>
        <SectionTitle title="Database schema" icon={<Database className="h-4 w-4" />} />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <SchemaBox name="reactions" cols={['input_equation', 'balanced_equation', 'matrix', 'rref', 'rank', 'nullity', 'null_space_basis', 'solutions']} />
          <SchemaBox name="compounds" cols={['reaction_id → reactions', 'formula', 'side', 'counts']} />
          <SchemaBox name="balanced_results" cols={['reaction_id → reactions', 'coefficients', 'balanced_equation', 'verified']} />
        </div>
      </Card>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-center text-xs text-muted"
      >
        No external chemical-balancing APIs were used. Every coefficient is computed by the engine in this repository.
      </motion.p>
    </div>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-600 text-white text-xs font-bold">{n}</span>
      <span>{text}</span>
    </li>
  );
}

function SchemaBox({ name, cols }: { name: string; cols: string[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="font-mono text-sm font-semibold text-brand-700">{name}</div>
      <ul className="mt-2 space-y-1">
        {cols.map((c) => (
          <li key={c} className="font-mono text-xs text-slate-600">{c}</li>
        ))}
      </ul>
    </div>
  );
}
