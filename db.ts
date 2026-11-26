import { supabase } from './supabase';
import type { BalanceResult, BalanceSolution, CompoundInfo } from '@/engine/balancer';
import { verifySolution } from '@/engine/balancer';
import { Fraction } from '@/engine/fraction';

export interface ReactionRow {
  id: string;
  input_equation: string;
  balanced_equation: string;
  reactants: string[];
  products: string[];
  elements: string[];
  matrix: unknown;
  rref: unknown;
  pivot_cols: number[];
  rank: number;
  nullity: number;
  null_space_basis: unknown;
  solutions: BalanceSolution[];
  has_multiple_solutions: boolean;
  created_at: string;
  compounds?: CompoundInfo[];
}

function matrixToJson(m: { num: bigint; den: bigint }[][]): [number, number][][] {
  return m.map((row) => row.map((f) => [Number(f.num), Number(f.den)]));
}

export async function saveReaction(result: BalanceResult): Promise<string | null> {
  if (!result.balanced || result.solutions.length === 0) return null;
  try {
    const basis = result.nullSpaceBasis.map((vec) =>
      vec.map((f) => [Number(f.num), Number(f.den)] as [number, number])
    );
    const { data, error } = await supabase
      .from('reactions')
      .insert({
        input_equation: result.input,
        balanced_equation: result.solutions[0].balancedEquation,
        reactants: result.reactants,
        products: result.products,
        elements: result.elements,
        matrix: matrixToJson(result.matrix),
        rref: matrixToJson(result.rref.matrix),
        pivot_cols: result.rref.pivotCols,
        rank: result.rank,
        nullity: result.nullity,
        null_space_basis: basis,
        solutions: result.solutions,
        has_multiple_solutions: result.solutions.length > 1 || result.nullity > 1,
      })
      .select('id')
      .single();

    if (error || !data) {
      console.error('saveReaction insert failed:', error?.message);
      return null;
    }
    const reactionId = data.id;

    const compoundRows = result.compounds.map((c) => ({
      reaction_id: reactionId,
      formula: c.formula,
      side: c.side,
      counts: c.counts,
    }));
    const { error: compErr } = await supabase.from('compounds').insert(compoundRows);
    if (compErr) console.error('compounds insert failed:', compErr.message);

    const resultRows = result.solutions.map((s) => ({
      reaction_id: reactionId,
      coefficients: s.coefficients,
      balanced_equation: s.balancedEquation,
      verified: verifySolution(result.compounds, result.elements, s.coefficients),
    }));
    const { error: resErr } = await supabase.from('balanced_results').insert(resultRows);
    if (resErr) console.error('balanced_results insert failed:', resErr.message);

    return reactionId;
  } catch (e) {
    console.error('saveReaction exception:', e);
    return null;
  }
}

export async function listReactions(limit = 50): Promise<ReactionRow[]> {
  const { data, error } = await supabase
    .from('reactions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('listReactions failed:', error.message);
    return [];
  }
  return (data || []) as unknown as ReactionRow[];
}

export async function getReaction(id: string): Promise<ReactionRow | null> {
  const { data, error } = await supabase
    .from('reactions')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('getReaction failed:', error.message);
    return null;
  }
  if (!data) return null;
  const row = data as unknown as ReactionRow;
  const { data: comps } = await supabase
    .from('compounds')
    .select('formula,side,counts')
    .eq('reaction_id', id);
  if (comps) {
    row.compounds = (comps as { formula: string; side: 'reactant' | 'product'; counts: Record<string, number> }[]).map(
      (c) => ({ formula: c.formula, side: c.side, counts: c.counts })
    );
  }
  return row;
}

export async function deleteReaction(id: string): Promise<boolean> {
  const { error } = await supabase.from('reactions').delete().eq('id', id);
  if (error) {
    console.error('deleteReaction failed:', error.message);
    return false;
  }
  return true;
}

export interface DashboardStats {
  totalReactions: number;
  uniqueElements: number;
  multipleSolutionCount: number;
  recent: ReactionRow[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const recent = await listReactions(5);
  const elementSet = new Set<string>();
  for (const r of recent) {
    for (const el of r.elements || []) elementSet.add(el);
  }
  // Pull all for accurate counts (small app).
  const all = await listReactions(500);
  const allElements = new Set<string>();
  for (const r of all) {
    for (const el of r.elements || []) allElements.add(el);
  }
  return {
    totalReactions: all.length,
    uniqueElements: allElements.size,
    multipleSolutionCount: all.filter((r) => r.has_multiple_solutions).length,
    recent,
  };
}

export function fractionFromStored(num: number, den: number): Fraction {
  return new Fraction(BigInt(num), BigInt(den));
}
