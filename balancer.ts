import { Fraction } from './fraction';
import { Matrix, rref, nullSpaceBasis, matrixRank, cloneMatrix, RrefResult } from './linearAlgebra';
import { parseEquation, parseFormula, ElementCounts, EquationError, FormulaError } from './chemicalParser';

export interface CompoundInfo {
  formula: string;
  side: 'reactant' | 'product';
  counts: ElementCounts;
}

export interface BalanceSolution {
  coefficients: number[];
  integerVectors: number[][];
  balancedEquation: string;
}

export interface BalanceResult {
  input: string;
  reactants: string[];
  products: string[];
  compounds: CompoundInfo[];
  elements: string[];
  matrix: Matrix; // rows = elements, cols = compounds; reactants positive, products negative
  rref: RrefResult;
  rank: number;
  nullity: number;
  nullSpaceBasis: Fraction[][];
  solutions: BalanceSolution[];
  balanced: boolean;
  error?: string;
}

export class BalanceError extends Error {}

// Build the element-by-compound coefficient matrix.
// Reactant columns positive, product columns negative.
function buildMatrix(compounds: CompoundInfo[], elements: string[]): Matrix {
  const matrix: Matrix = [];
  for (const el of elements) {
    const row: Fraction[] = [];
    for (const c of compounds) {
      const cnt = c.counts[el] || 0;
      const signed = c.side === 'reactant' ? cnt : -cnt;
      row.push(new Fraction(BigInt(signed)));
    }
    matrix.push(row);
  }
  return matrix;
}

// Convert a rational null-space vector into the smallest all-positive integer vector.
// Returns null if any coefficient is zero or cannot be made positive uniformly.
function toIntegerVector(vec: Fraction[]): number[] | null {
  if (vec.every((f) => f.isZero())) return null;
  // Determine sign: we want all coefficients positive. Flip sign if majority are negative.
  let negCount = 0;
  for (const f of vec) if (f.isNegative()) negCount++;
  const flip = negCount > vec.length / 2;
  const working = flip ? vec.map((f) => f.negate()) : vec;

  // Scale by LCM of denominators.
  let denomLcm = 1n;
  for (const f of working) {
    if (f.den > 1n) denomLcm = (denomLcm * f.den) / Fraction.gcd(denomLcm, f.den);
  }
  const ints = working.map((f) => (f.num * denomLcm) / f.den);

  // Reduce by GCD.
  let g = 0n;
  for (const v of ints) {
    const a = v < 0n ? -v : v;
    if (a > 0n) g = g === 0n ? a : Fraction.gcd(g, a);
  }
  if (g === 0n) return null;
  const reduced = ints.map((v) => Number(v / g));

  // Require all strictly positive.
  if (reduced.some((v) => v <= 0)) return null;
  return reduced;
}

function formatEquation(compounds: string[], coefficients: number[], reactantCount: number): string {
  const parts: string[] = [];
  for (let i = 0; i < compounds.length; i++) {
    const coef = coefficients[i];
    const token = coef === 1 ? compounds[i] : `${coef}${compounds[i]}`;
    parts.push(token);
  }
  const reactantTokens = parts.slice(0, reactantCount).join(' + ');
  const productTokens = parts.slice(reactantCount).join(' + ');
  return `${reactantTokens} -> ${productTokens}`;
}

export function balanceEquation(input: string): BalanceResult {
  let parsed;
  try {
    parsed = parseEquation(input);
  } catch (e) {
    if (e instanceof EquationError) {
      return emptyResult(input, e.message);
    }
    return emptyResult(input, 'Failed to parse equation');
  }

  const compounds: CompoundInfo[] = [];
  try {
    for (const r of parsed.reactants) {
      compounds.push({ formula: r, side: 'reactant', counts: parseFormula(r) });
    }
    for (const p of parsed.products) {
      compounds.push({ formula: p, side: 'product', counts: parseFormula(p) });
    }
  } catch (e) {
    if (e instanceof FormulaError) {
      return emptyResult(input, e.message);
    }
    return emptyResult(input, 'Failed to parse a chemical formula');
  }

  // Collect unique elements across all compounds.
  const elementSet = new Set<string>();
  for (const c of compounds) {
    for (const el of Object.keys(c.counts)) elementSet.add(el);
  }
  const elements = Array.from(elementSet).sort();

  // Verify every element appears on both sides (otherwise unsolvable).
  for (const el of elements) {
    const inReact = compounds.some((c, i) => i < parsed.reactants.length && (c.counts[el] || 0) > 0);
    const inProd = compounds.some((c, i) => i >= parsed.reactants.length && (c.counts[el] || 0) > 0);
    if (!inReact || !inProd) {
      return fullResult(input, parsed, compounds, elements, [], { rank: 0, pivotCols: [], matrix: [], rowCount: 0, colCount: 0 }, false, `Element "${el}" appears on only one side of the equation`);
    }
  }

  const matrix = buildMatrix(compounds, elements);
  const rrefRes = rref(matrix);
  const rank = rrefRes.rank;
  const basis = nullSpaceBasis(matrix);
  const nullity = basis.length;

  if (nullity === 0) {
    return fullResult(input, parsed, compounds, elements, matrix, rrefRes, false, 'Equation has no non-trivial balancing solution (nullity is 0)', [], basis, nullity, rank);
  }

  // Build all valid positive-integer solutions from basis vectors and simple combinations.
  const solutions: BalanceSolution[] = [];
  const compoundFormulas = [...parsed.reactants, ...parsed.products];

  // Individual basis vectors.
  for (const vec of basis) {
    const ints = toIntegerVector(vec);
    if (ints) {
      solutions.push({
        coefficients: ints,
        integerVectors: [ints],
        balancedEquation: formatEquation(compoundFormulas, ints, parsed.reactants.length),
      });
    }
  }

  // For nullity >= 2, also generate a few positive combinations of basis vectors.
  if (nullity >= 2) {
    const combos: number[][] = [];
    for (let a = 1; a <= 6; a++) {
      for (let b = 1; b <= 6; b++) {
        if (a === 1 && b === 1) continue; // already covered by basis sum
        const combined = basis[0].map((_, idx) => basis[0][idx].mul(new Fraction(BigInt(a))).add(basis[1][idx].mul(new Fraction(BigInt(b)))));
        const ints = toIntegerVector(combined);
        if (ints) combos.push(ints);
      }
    }
    // Deduplicate and add up to 4 combos that differ from basis vectors.
    const seen = new Set(solutions.map((s) => s.coefficients.join(',')));
    for (const c of combos) {
      const key = c.join(',');
      if (!seen.has(key)) {
        seen.add(key);
        solutions.push({
          coefficients: c,
          integerVectors: [c],
          balancedEquation: formatEquation(compoundFormulas, c, parsed.reactants.length),
        });
      }
      if (solutions.length >= 5) break;
    }
  }

  if (solutions.length === 0) {
    return fullResult(input, parsed, compounds, elements, matrix, rrefRes, false, 'No valid all-positive integer balancing found from the null space basis', [], basis, nullity, rank);
  }

  return fullResult(input, parsed, compounds, elements, matrix, rrefRes, true, undefined, solutions, basis, nullity, rank);
}

function emptyResult(input: string, error: string): BalanceResult {
  return {
    input,
    reactants: [],
    products: [],
    compounds: [],
    elements: [],
    matrix: [],
    rref: { matrix: [], pivotCols: [], rank: 0, rowCount: 0, colCount: 0 },
    rank: 0,
    nullity: 0,
    nullSpaceBasis: [],
    solutions: [],
    balanced: false,
    error,
  };
}

function fullResult(
  input: string,
  parsed: { reactants: string[]; products: string[] },
  compounds: CompoundInfo[],
  elements: string[],
  matrix: Matrix,
  rrefRes: RrefResult,
  balanced: boolean,
  error?: string,
  solutions: BalanceSolution[] = [],
  basis: Fraction[][] = [],
  nullity = 0,
  rank = 0
): BalanceResult {
  return {
    input,
    reactants: parsed.reactants,
    products: parsed.products,
    compounds,
    elements,
    matrix,
    rref: rrefRes,
    rank: rank || rrefRes.rank,
    nullity,
    nullSpaceBasis: basis,
    solutions,
    balanced,
    error,
  };
}

// Verify atom conservation for a given integer coefficient vector.
export function verifySolution(compounds: CompoundInfo[], elements: string[], coefficients: number[]): boolean {
  for (const el of elements) {
    let left = 0;
    let right = 0;
    for (let i = 0; i < compounds.length; i++) {
      const cnt = compounds[i].counts[el] || 0;
      if (compounds[i].side === 'reactant') left += cnt * coefficients[i];
      else right += cnt * coefficients[i];
    }
    if (left !== right) return false;
  }
  return true;
}

export { cloneMatrix, matrixRank };
