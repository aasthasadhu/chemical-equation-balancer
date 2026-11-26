// Stack-based chemical formula parser supporting parentheses () and brackets [].
// Returns a map of element symbol -> atom count for one compound.

export type ElementCounts = Record<string, number>;

const OPEN = new Set(['(', '[', '{']);
const CLOSE_MAP: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

const ELEMENT_RE = /^[A-Z][a-z]?$/;

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

export class FormulaError extends Error {}

// Merge a child count map into a parent with a multiplier.
function mergeCounts(parent: ElementCounts, child: ElementCounts, mult: number): void {
  for (const [el, count] of Object.entries(child)) {
    parent[el] = (parent[el] || 0) + count * mult;
  }
}

// Parse a single chemical formula into element counts.
export function parseFormula(formula: string): ElementCounts {
  const trimmed = formula.trim();
  if (!trimmed) throw new FormulaError('Empty formula');

  const stack: ElementCounts[] = [{}];
  let i = 0;
  const n = trimmed.length;

  while (i < n) {
    const ch = trimmed[i];

    if (OPEN.has(ch)) {
      stack.push({});
      i++;
      continue;
    }

    if (ch in CLOSE_MAP) {
      // Read trailing number if any.
      i++;
      let numStr = '';
      while (i < n && isDigit(trimmed[i])) {
        numStr += trimmed[i];
        i++;
      }
      const mult = numStr === '' ? 1 : parseInt(numStr, 10);
      if (stack.length < 2) throw new FormulaError(`Unmatched "${ch}" in formula "${formula}"`);
      const top = stack.pop()!;
      mergeCounts(stack[stack.length - 1], top, mult);
      continue;
    }

    // Element: uppercase optionally followed by one lowercase letter.
    if (ch >= 'A' && ch <= 'Z') {
      let sym = ch;
      i++;
      if (i < n && trimmed[i] >= 'a' && trimmed[i] <= 'z') {
        sym += trimmed[i];
        i++;
      }
      if (!ELEMENT_RE.test(sym)) throw new FormulaError(`Invalid element symbol "${sym}" in "${formula}"`);
      let numStr = '';
      while (i < n && isDigit(trimmed[i])) {
        numStr += trimmed[i];
        i++;
      }
      const count = numStr === '' ? 1 : parseInt(numStr, 10);
      if (count <= 0) throw new FormulaError(`Invalid count for element ${sym} in "${formula}"`);
      const cur = stack[stack.length - 1];
      cur[sym] = (cur[sym] || 0) + count;
      continue;
    }

    if (ch === '·' || ch === '•') {
      // Hydrate dot, e.g. CuSO4·5H2O — treat as additive, no special handling needed.
      i++;
      continue;
    }

    throw new FormulaError(`Unexpected character "${ch}" in formula "${formula}"`);
  }

  if (stack.length !== 1) throw new FormulaError(`Unmatched bracket in formula "${formula}"`);
  const result = stack[0];
  if (Object.keys(result).length === 0) throw new FormulaError(`No elements parsed in "${formula}"`);
  return result;
}

export interface ParsedEquation {
  reactants: string[];
  products: string[];
}

export class EquationError extends Error {}

const ARROWS = ['->', '→', '⟶', '=>', '⇒', '⟶'];

// Split a raw equation string into reactant and product compound formulas.
export function parseEquation(input: string): ParsedEquation {
  let text = input.trim();
  if (!text) throw new EquationError('Empty equation');

  let arrowIdx = -1;
  let arrowLen = 0;
  for (const arrow of ARROWS) {
    const idx = text.indexOf(arrow);
    if (idx !== -1) {
      if (arrowIdx === -1 || idx < arrowIdx) {
        arrowIdx = idx;
        arrowLen = arrow.length;
      }
    }
  }
  if (arrowIdx === -1) throw new EquationError('No reaction arrow (use "->") found in equation');

  const left = text.slice(0, arrowIdx).trim();
  const right = text.slice(arrowIdx + arrowLen).trim();
  if (!left || !right) throw new EquationError('Equation must have compounds on both sides of the arrow');

  const splitSides = (side: string): string[] =>
    side
      .split('+')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

  const reactants = splitSides(left);
  const products = splitSides(right);
  if (reactants.length === 0 || products.length === 0) {
    throw new EquationError('Equation must have at least one reactant and one product');
  }
  return { reactants, products };
}
