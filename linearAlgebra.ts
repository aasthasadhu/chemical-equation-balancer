import { Fraction } from './fraction';

export type Matrix = Fraction[][];

export interface RrefResult {
  matrix: Matrix;
  pivotCols: number[];
  rank: number;
  rowCount: number;
  colCount: number;
}

export function cloneMatrix(m: Matrix): Matrix {
  return m.map((row) => row.map((c) => new Fraction(c.num, c.den)));
}

export function identity(n: number): Matrix {
  const m: Matrix = [];
  for (let i = 0; i < n; i++) {
    const row: Fraction[] = [];
    for (let j = 0; j < n; j++) row.push(i === j ? new Fraction(1n) : new Fraction(0n));
    m.push(row);
  }
  return m;
}

// Reduced row echelon form via Gauss-Jordan elimination with exact fractions.
// Returns the reduced matrix, the pivot column indices (in order), and the rank.
export function rref(matrix: Matrix): RrefResult {
  const m = cloneMatrix(matrix);
  const rows = m.length;
  if (rows === 0) return { matrix: m, pivotCols: [], rank: 0, rowCount: 0, colCount: 0 };
  const cols = m[0].length;
  let pivotCols: number[] = [];
  let pivotRow = 0;

  for (let col = 0; col < cols && pivotRow < rows; col++) {
    // Find a non-zero entry at or below pivotRow in this column.
    let sel = -1;
    for (let r = pivotRow; r < rows; r++) {
      if (!m[r][col].isZero()) {
        sel = r;
        break;
      }
    }
    if (sel === -1) continue;

    if (sel !== pivotRow) {
      [m[pivotRow], m[sel]] = [m[sel], m[pivotRow]];
    }
    const piv = new Fraction(m[pivotRow][col].num, m[pivotRow][col].den);
    if (!piv.equals(new Fraction(1n))) {
      for (let c = 0; c < cols; c++) m[pivotRow][c] = m[pivotRow][c].div(piv);
    }
    for (let r = 0; r < rows; r++) {
      if (r === pivotRow) continue;
      const factor = m[r][col];
      if (factor.isZero()) continue;
      for (let c = 0; c < cols; c++) {
        m[r][c] = m[r][c].sub(factor.mul(m[pivotRow][c]));
      }
    }
    pivotCols.push(col);
    pivotRow++;
  }

  return { matrix: m, pivotCols, rank: pivotCols.length, rowCount: rows, colCount: cols };
}

// Compute the null space basis of matrix A (rows x cols).
// Each basis vector is a Fraction[] of length cols.
// Pivots determine which columns are free; for each free variable, set it to 1
// and solve the pivot variables from the RREF.
export function nullSpaceBasis(matrix: Matrix): Fraction[][] {
  const rows = matrix.length;
  if (rows === 0) return [];
  const cols = matrix[0].length;
  const { matrix: r, pivotCols } = rref(matrix);
  const freeCols: number[] = [];
  for (let c = 0; c < cols; c++) {
    if (!pivotCols.includes(c)) freeCols.push(c);
  }
  const basis: Fraction[][] = [];
  for (const freeCol of freeCols) {
    const vec: Fraction[] = new Array(cols).fill(0).map(() => new Fraction(0n));
    vec[freeCol] = new Fraction(1n);
    for (let i = 0; i < pivotCols.length; i++) {
      const pivCol = pivotCols[i];
      // Row i has a leading 1 at pivCol. The free variable contributes -r[i][freeCol].
      vec[pivCol] = r[i][freeCol].negate();
    }
    basis.push(vec);
  }
  return basis;
}

export function matrixRank(matrix: Matrix): number {
  if (matrix.length === 0) return 0;
  return rref(matrix).rank;
}
