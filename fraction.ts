// Exact rational arithmetic using BigInt.
// Avoids floating-point rounding when computing integer coefficients.

export class Fraction {
  num: bigint;
  den: bigint;

  constructor(numerator: number | bigint, denominator: number | bigint = 1n) {
    let n = typeof numerator === 'number' ? BigInt(numerator) : numerator;
    let d = typeof denominator === 'number' ? BigInt(denominator) : denominator;
    if (d === 0n) throw new Error('Denominator cannot be zero');
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = Fraction.gcd(abs(n), d);
    this.num = n / g;
    this.den = d / g;
  }

  static gcd(a: bigint, b: bigint): bigint {
    a = abs(a);
    b = abs(b);
    while (b) {
      [a, b] = [b, a % b];
    }
    return a || 1n;
  }

  static lcm(a: bigint, b: bigint): bigint {
    if (a === 0n || b === 0n) return 0n;
    return abs(a * b) / Fraction.gcd(a, b);
  }

  add(other: Fraction): Fraction {
    const d = Fraction.lcm(this.den, other.den);
    return new Fraction((this.num * (d / this.den)) + (other.num * (d / other.den)), d);
  }

  sub(other: Fraction): Fraction {
    return this.add(other.negate());
  }

  mul(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  div(other: Fraction): Fraction {
    if (other.num === 0n) throw new Error('Division by zero fraction');
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  negate(): Fraction {
    return new Fraction(-this.num, this.den);
  }

  isZero(): boolean {
    return this.num === 0n;
  }

  isNegative(): boolean {
    return this.num < 0n;
  }

  equals(other: Fraction): boolean {
    return this.num === other.num && this.den === other.den;
  }

  sign(): number {
    if (this.num > 0n) return 1;
    if (this.num < 0n) return -1;
    return 0;
  }

  toNumber(): number {
    return Number(this.num) / Number(this.den);
  }

  toString(): string {
    if (this.den === 1n) return this.num.toString();
    return `${this.num}/${this.den}`;
  }
}

function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

export function bigAbs(n: bigint): bigint {
  return abs(n);
}
