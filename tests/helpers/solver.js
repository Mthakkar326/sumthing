/**
 * Test-only brute-force solver for Sumthing deals.
 *
 * Finds expressions that use every number exactly once with + - * / and
 * parentheses and equal the target. Arithmetic is exact (fractions), so a
 * solution here is correct by the game's rules regardless of floating point.
 * Expressions use ASCII operators (* and /) and are fully parenthesised.
 */

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

const frac = (n, d = 1) => {
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};

const combine = (a, b) => {
  const results = [
    { value: frac(a.value.n * b.value.d + b.value.n * a.value.d, a.value.d * b.value.d), expr: `(${a.expr}+${b.expr})` },
    { value: frac(a.value.n * b.value.d - b.value.n * a.value.d, a.value.d * b.value.d), expr: `(${a.expr}-${b.expr})` },
    { value: frac(b.value.n * a.value.d - a.value.n * b.value.d, a.value.d * b.value.d), expr: `(${b.expr}-${a.expr})` },
    { value: frac(a.value.n * b.value.n, a.value.d * b.value.d), expr: `(${a.expr}*${b.expr})` },
  ];
  if (b.value.n !== 0) {
    results.push({ value: frac(a.value.n * b.value.d, a.value.d * b.value.n), expr: `(${a.expr}/${b.expr})` });
  }
  if (a.value.n !== 0) {
    results.push({ value: frac(b.value.n * a.value.d, b.value.d * a.value.n), expr: `(${b.expr}/${a.expr})` });
  }
  return results;
};

const stripOuterParens = (expr) => {
  if (!expr.startsWith('(') || !expr.endsWith(')')) return expr;
  let depth = 0;
  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === '(') depth++;
    if (expr[i] === ')') depth--;
    if (depth === 0 && i < expr.length - 1) return expr;
  }
  return expr.slice(1, -1);
};

/**
 * Yields every solution expression (may contain duplicates for equivalent forms).
 * @param {number[]} numbers
 * @param {number} target
 */
export function* solutions(numbers, target) {
  const start = numbers.map((n) => ({ value: frac(n), expr: String(n) }));

  function* search(items) {
    if (items.length === 1) {
      const { value, expr } = items[0];
      if (value.d === 1 && value.n === target) yield stripOuterParens(expr);
      return;
    }
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const rest = items.filter((_, k) => k !== i && k !== j);
        for (const combined of combine(items[i], items[j])) {
          yield* search([...rest, combined]);
        }
      }
    }
  }

  yield* search(start);
}

/**
 * Returns the first solution found, or null if the deal has none.
 * @param {number[]} numbers
 * @param {number} target
 * @returns {string | null}
 */
export const solve = (numbers, target) => {
  for (const expr of solutions(numbers, target)) return expr;
  return null;
};
