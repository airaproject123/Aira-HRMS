/**
 * Deterministic, rule-driven payroll engine. Pure function over inputs — no DB,
 * no side effects — so it is trivially testable and runs inside a BullMQ worker.
 *
 * Nothing is hardcoded: every number is sourced from salary_components.rule.
 * Formulas are evaluated by a SAFE expression evaluator over a fixed variable
 * set — never `eval`.
 */

export type CalcType = "fixed" | "percentage" | "formula" | "slab";
export type ComponentType = "earning" | "deduction" | "statutory";

export interface ComponentRule {
  amount?: number;                 // fixed
  base?: string;                   // percentage / formula variable (e.g. "BASIC")
  percent?: number;                // percentage
  expr?: string;                   // formula
  slabs?: { upTo: number | null; rate: number; flat?: number }[]; // slab (PT/TDS)
  cap?: number;                    // optional cap on the computed amount
}

export interface ComponentInput {
  code: string;
  name: string;
  type: ComponentType;
  calcType: CalcType;
  rule: ComponentRule;
  sequence: number;
}

export interface PayrollInput {
  ctcAnnual: number;
  components: ComponentInput[];
  paidDaysInMonth: number;
  lopDays: number;
}

export interface PayslipLine {
  code: string;
  name: string;
  type: ComponentType;
  amount: number;
}

export interface PayrollResult {
  gross: number;
  deductions: number;
  net: number;
  lopAmount: number;
  breakdown: PayslipLine[];
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Safe arithmetic expression evaluator over a fixed variable map. */
export function evalExpr(expr: string, vars: Record<string, number>): number {
  // Allowed: digits, decimal points, operators + - * / ( ), whitespace, and var names.
  const tokens = expr.match(/[A-Za-z_][A-Za-z0-9_]*|\d+\.?\d*|[-+*/()]/g) ?? [];
  const substituted = tokens
    .map((tok) => {
      if (/^[A-Za-z_]/.test(tok)) {
        if (!(tok in vars)) throw new Error(`Unknown variable in formula: ${tok}`);
        return String(vars[tok]);
      }
      return tok;
    })
    .join(" ");
  if (!/^[-+*/()\d.\s]+$/.test(substituted)) {
    throw new Error(`Illegal characters in formula: ${expr}`);
  }
  // eslint-disable-next-line no-new-func
  const fn = new Function(`"use strict"; return (${substituted});`);
  const result = fn();
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error(`Formula did not evaluate to a finite number: ${expr}`);
  }
  return result;
}

function slabAmount(base: number, slabs: NonNullable<ComponentRule["slabs"]>): number {
  let prev = 0;
  for (const slab of slabs) {
    const upper = slab.upTo ?? Infinity;
    if (base <= upper) {
      return (slab.flat ?? 0) + (base - prev) * slab.rate;
    }
    prev = upper;
  }
  return 0;
}

export function runPayroll(input: PayrollInput): PayrollResult {
  const monthlyCtc = input.ctcAnnual / 12;
  const vars: Record<string, number> = { CTC: monthlyCtc, GROSS: monthlyCtc };
  const lines: PayslipLine[] = [];

  const ordered = [...input.components].sort((a, b) => a.sequence - b.sequence);

  // First pass: earnings define the variable set (BASIC, HRA, ...).
  for (const c of ordered) {
    let amount = 0;
    switch (c.calcType) {
      case "fixed":
        amount = c.rule.amount ?? 0;
        break;
      case "percentage": {
        const base = c.rule.base ? vars[c.rule.base] ?? 0 : monthlyCtc;
        amount = (base * (c.rule.percent ?? 0)) / 100;
        break;
      }
      case "formula":
        amount = evalExpr(c.rule.expr ?? "0", vars);
        break;
      case "slab": {
        const base = c.rule.base ? vars[c.rule.base] ?? 0 : monthlyCtc;
        amount = slabAmount(base, c.rule.slabs ?? []);
        break;
      }
    }
    if (c.rule.cap != null) amount = Math.min(amount, c.rule.cap);
    amount = round2(amount);
    vars[c.code] = amount;
    lines.push({ code: c.code, name: c.name, type: c.type, amount });
  }

  let gross = round2(lines.filter((l) => l.type === "earning").reduce((s, l) => s + l.amount, 0));
  if (gross === 0) gross = round2(monthlyCtc); // fallback when no explicit earnings

  // Loss of pay: proportional to LOP days.
  const lopAmount =
    input.paidDaysInMonth > 0 ? round2((gross / input.paidDaysInMonth) * input.lopDays) : 0;

  const deductions = round2(
    lines
      .filter((l) => l.type === "deduction" || l.type === "statutory")
      .reduce((s, l) => s + l.amount, 0) + lopAmount,
  );

  if (lopAmount > 0) {
    lines.push({ code: "LOP", name: "Loss of Pay", type: "deduction", amount: lopAmount });
  }

  const net = round2(gross - deductions);
  return { gross, deductions, net, lopAmount, breakdown: lines };
}
