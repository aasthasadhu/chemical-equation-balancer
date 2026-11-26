import { Fraction } from '@/engine/fraction';

export function FractionCell({ f }: { f: Fraction }) {
  if (f.den === 1n) {
    return <span className={f.isNegative() ? 'text-danger' : 'text-ink'}>{f.num.toString()}</span>;
  }
  return (
    <span className="inline-flex flex-col items-center leading-none text-ink">
      <span className="text-[10px]">{f.num.toString()}</span>
      <span className="my-0.5 h-px w-4 bg-ink/60" />
      <span className="text-[10px]">{f.den.toString()}</span>
    </span>
  );
}

export function MatrixView({
  matrix,
  rowLabels,
  colLabels,
  highlightPivotCols,
}: {
  matrix: Fraction[][];
  rowLabels?: string[];
  colLabels?: string[];
  highlightPivotCols?: number[];
}) {
  if (matrix.length === 0) {
    return <div className="text-sm text-muted">Empty matrix</div>;
  }
  const cols = matrix[0].length;
  const pivotSet = new Set(highlightPivotCols || []);
  return (
    <div className="overflow-x-auto scrollbar-slim">
      <table className="border-collapse text-sm">
        <tbody>
          {colLabels && (
            <tr>
              {rowLabels && <th />}
              {colLabels.map((c, i) => (
                <th
                  key={i}
                  className={`px-3 py-1.5 text-center font-semibold text-xs ${
                    pivotSet.has(i) ? 'text-brand-700 bg-brand-50' : 'text-muted'
                  }`}
                >
                  {c}
                </th>
              ))}
            </tr>
          )}
          {matrix.map((row, r) => (
            <tr key={r}>
              {rowLabels && (
                <td className="pr-3 text-right font-semibold text-xs text-brand-700 whitespace-nowrap">{rowLabels[r]}</td>
              )}
              {row.map((cell, c) => (
                <td
                  key={c}
                  className={`px-3 py-2 text-center font-mono border border-slate-100 ${
                    pivotSet.has(c) ? 'bg-brand-50/50' : 'bg-white'
                  }`}
                >
                  <FractionCell f={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function VectorView({ vec, labels }: { vec: Fraction[]; labels?: string[] }) {
  return (
    <div className="inline-flex flex-col gap-1 font-mono text-sm">
      <div className="h-px w-px" />
      {vec.map((f, i) => (
        <div key={i} className="flex items-center gap-2">
          {labels && <span className="text-xs text-muted w-12 text-right">{labels[i]}</span>}
          <span className="min-w-[2.5rem] text-center">
            <FractionCell f={f} />
          </span>
        </div>
      ))}
    </div>
  );
}
