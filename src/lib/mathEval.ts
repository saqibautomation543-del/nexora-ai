/**
 * Safe arithmetic expression evaluator (recursive descent, no eval).
 * Supports + - * / % ^, parentheses, decimals, unary minus,
 * constants pi/e, and functions sqrt, abs, round, floor, ceil.
 * Percent postfix: 50% = 0.5.
 */

type Token =
  | { type: "num"; value: number }
  | { type: "op"; value: string }
  | { type: "func"; value: string }
  | { type: "lparen" }
  | { type: "rparen" };

const FUNCTIONS: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  round: Math.round,
  floor: Math.floor,
  ceil: Math.ceil,
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.replace(/,/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  while (i < s.length) {
    const ch = s[i];
    if (ch === " " || ch === "\t") {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < s.length && /[0-9.]/.test(s[i])) num += s[i++];
      const value = Number(num);
      if (!Number.isFinite(value)) throw new Error(`Invalid number: ${num}`);
      tokens.push({ type: "num", value });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let word = "";
      while (i < s.length && /[a-zA-Z]/.test(s[i])) word += s[i++];
      const w = word.toLowerCase();
      if (w === "pi") tokens.push({ type: "num", value: Math.PI });
      else if (w === "e") tokens.push({ type: "num", value: Math.E });
      else if (w in FUNCTIONS) tokens.push({ type: "func", value: w });
      else throw new Error(`Unknown name: ${word}`);
      continue;
    }
    if (ch === "(") tokens.push({ type: "lparen" });
    else if (ch === ")") tokens.push({ type: "rparen" });
    else if ("+-*/%^".includes(ch)) tokens.push({ type: "op", value: ch });
    else throw new Error(`Unexpected character: ${ch}`);
    i++;
  }
  return tokens;
}

export function evaluateExpression(input: string): number {
  const tokens = tokenize(input);
  if (tokens.length === 0) throw new Error("Empty expression");
  let pos = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseExpr(): number {
    let value = parseTerm();
    while (peek()?.type === "op" && (peek() as { value: string }).value.match(/^[+-]$/)) {
      const op = (next() as { value: string }).value;
      const rhs = parseTerm();
      value = op === "+" ? value + rhs : value - rhs;
    }
    return value;
  }

  function parseTerm(): number {
    let value = parseFactor();
    while (
      peek()?.type === "op" &&
      ["*", "/", "%"].includes((peek() as { value: string }).value)
    ) {
      const op = (next() as { value: string }).value;
      const rhs = parseFactor();
      if (op === "*") value *= rhs;
      else if (op === "/") {
        if (rhs === 0) throw new Error("Division by zero");
        value /= rhs;
      } else {
        if (rhs === 0) throw new Error("Division by zero");
        value %= rhs;
      }
    }
    return value;
  }

  function parseFactor(): number {
    let base = parseUnary();
    if (peek()?.type === "op" && (peek() as { value: string }).value === "^") {
      next();
      const exp = parseFactor(); // right-associative
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === "op" && (peek() as { value: string }).value === "-") {
      next();
      return -parseUnary();
    }
    if (peek()?.type === "op" && (peek() as { value: string }).value === "+") {
      next();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let value = parsePrimary();
    // Percent postfix only when % is not a binary modulo (i.e. followed by
    // an operator, closing paren, or end of input).
    while (peek()?.type === "op" && (peek() as { value: string }).value === "%") {
      const after: Token | undefined = tokens[pos + 1];
      // Ambiguity: "10 % 3" is modulo; "50% + 10" / "50%" is percent.
      // If a number or "(" follows %, treat as modulo (handled in parseTerm).
      if (after && (after.type === "num" || after.type === "lparen" || after.type === "func")) break;
      next();
      value = value / 100;
    }
    return value;
  }

  function parsePrimary(): number {
    const tok = next();
    if (!tok) throw new Error("Unexpected end of expression");
    if (tok.type === "num") return tok.value;
    if (tok.type === "func") {
      if (peek()?.type !== "lparen") throw new Error(`Expected ( after ${tok.value}`);
      next();
      const arg = parseExpr();
      if (peek()?.type !== "rparen") throw new Error("Expected )");
      next();
      return FUNCTIONS[tok.value](arg);
    }
    if (tok.type === "lparen") {
      const value = parseExpr();
      if (peek()?.type !== "rparen") throw new Error("Expected )");
      next();
      return value;
    }
    throw new Error("Unexpected token in expression");
  }

  const result = parseExpr();
  if (pos !== tokens.length) throw new Error("Could not parse the full expression");
  if (!Number.isFinite(result)) throw new Error("Result is not a finite number");
  return result;
}

export function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toLocaleString("en-US");
  const rounded = Math.round(n * 1e10) / 1e10;
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 10 });
}
