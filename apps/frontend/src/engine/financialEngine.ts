import { EngineName } from "../calculators/types";

type Input = Record<string, number | string>;
type Row = Record<string, number | string>;

export interface CalculatorResult {
  summary: Record<string, number | string>;
  schedule: Row[];
  chart: { label: string; value: number }[];
  futureValue?: number;
  rate?: number;
  error?: string;
}

export const CASHFLOW_SIGN_MESSAGE = "IRR/XIRR requires at least one investment outflow and one return inflow.";
export const CASHFLOW_DATE_MESSAGE = "XIRR needs payments on at least two different dates.";
export const RATE_FAILURE_MESSAGE = "IRR/XIRR could not find a reliable rate for these cashflows.";

export function runCalculator(engine: EngineName, input: Input): CalculatorResult {
  const v = (key: string) => Number(input[key] || 0);
  switch (engine) {
    case "standardSip": return standardSip(v("monthlyInvestment"), v("annualReturn"), v("years"));
    case "stepUpSip": return stepUpSip(v("monthlyInvestment"), v("annualReturn"), v("years"), v("annualIncrease"), String(input.stepUpType ?? "percentage"), v("annualStepUpAmount"));
    case "lumpsum": return lumpsum(v("principal"), v("annualReturn"), v("years"));
    case "goalSip": return goalSip(v("goalAmount"), v("annualReturn"), v("years"));
    case "swp": return swp(v("corpus"), v("monthlyWithdrawal"), v("annualReturn"), v("years"));
    case "ppf": return ppf(v("yearlyInvestment"), v("annualReturn"), v("years"));
    case "sipVsLumpsum": return sipVsLumpsum(v("monthlyInvestment"), v("principal"), v("annualReturn"), v("years"));
    case "xirr": return xirr(String(input.datedCashflows ?? ""));
    case "irr": return irr(String(input.cashflows ?? ""));
  }
}

function standardSip(monthly: number, annualReturn: number, years: number): CalculatorResult {
  const months = Math.round(years * 12);
  const rate = annualReturn / 1200;
  const futureValue = rate === 0 ? monthly * months : monthly * (((1 + rate) ** months - 1) / rate) * (1 + rate);
  const invested = monthly * months;
  return withSchedule("Month", months, (month) => {
    const value = rate === 0 ? monthly * month : monthly * (((1 + rate) ** month - 1) / rate) * (1 + rate);
    return { period: month, invested: monthly * month, value };
  }, { "Future value": futureValue, "Total investment": invested, "Estimated gain": futureValue - invested }, futureValue);
}

function stepUpSip(monthly: number, annualReturn: number, years: number, annualIncrease: number, stepUpType = "percentage", annualStepUpAmount = 0): CalculatorResult {
  const monthlyRate = annualReturn / 1200;
  let value = 0;
  let invested = 0;
  const schedule: Row[] = [];
  const flatValue = standardSip(monthly, annualReturn, years).futureValue ?? 0;
  const flatInvested = monthly * years * 12;
  let contribution = monthly;
  for (let year = 1; year <= years; year += 1) {
    contribution = stepUpType === "fixed_amount"
      ? monthly + annualStepUpAmount * (year - 1)
      : monthly * (1 + annualIncrease / 100) ** (year - 1);
    const annualInvestment = contribution * 12;
    for (let month = 1; month <= 12; month += 1) {
      value = (value + contribution) * (1 + monthlyRate);
      invested += contribution;
    }
    schedule.push({
      Year: year,
      "Monthly SIP": contribution,
      "Annual investment": annualInvestment,
      "Cumulative invested": invested,
      "Portfolio value": value,
      Gain: value - invested
    });
  }
  const summary = {
    "Total investment": invested,
    "Future value": value,
    "Estimated gain": value - invested,
    "Final monthly SIP": contribution,
    "Extra invested vs Flat SIP": invested - flatInvested,
    "Extra gain vs Flat SIP": (value - invested) - (flatValue - flatInvested)
  };
  return {
    summary,
    schedule,
    chart: schedule.map((row) => ({ label: String(row.Year), value: Number(row["Portfolio value"]) || 0 })),
    futureValue: value
  };
}

function lumpsum(principal: number, annualReturn: number, years: number): CalculatorResult {
  return withSchedule("Year", years, (year) => ({ period: year, invested: principal, value: principal * (1 + annualReturn / 100) ** year }), {
    "Future value": principal * (1 + annualReturn / 100) ** years,
    "Total investment": principal,
    "Estimated gain": principal * (1 + annualReturn / 100) ** years - principal
  }, principal * (1 + annualReturn / 100) ** years);
}

function goalSip(goal: number, annualReturn: number, years: number): CalculatorResult {
  const months = years * 12;
  const rate = annualReturn / 1200;
  const monthly = rate === 0 ? goal / months : goal / ((((1 + rate) ** months - 1) / rate) * (1 + rate));
  const base = standardSip(monthly, annualReturn, years);
  return { ...base, summary: { "Monthly SIP required": monthly, "Goal amount": goal, "Years": years } };
}

function swp(corpus: number, monthlyWithdrawal: number, annualReturn: number, years: number): CalculatorResult {
  const rate = annualReturn / 1200;
  let balance = corpus;
  const schedule = [];
  for (let month = 1; month <= years * 12; month += 1) {
    balance = Math.max(0, balance * (1 + rate) - monthlyWithdrawal);
    schedule.push({ period: month, withdrawal: monthlyWithdrawal, value: balance });
  }
  return pack(schedule, { "Corpus remaining": balance, "Total withdrawal": monthlyWithdrawal * years * 12, "Starting corpus": corpus }, balance);
}

function ppf(yearly: number, annualReturn: number, years: number): CalculatorResult {
  let value = 0;
  const schedule = [];
  for (let year = 1; year <= years; year += 1) {
    value = (value + yearly) * (1 + annualReturn / 100);
    schedule.push({ period: year, invested: yearly * year, value });
  }
  return pack(schedule, { "Maturity value": value, "Total investment": yearly * years, "Interest earned": value - yearly * years }, value);
}

function sipVsLumpsum(monthly: number, principal: number, annualReturn: number, years: number): CalculatorResult {
  const sip = standardSip(monthly, annualReturn, years);
  const lump = lumpsum(principal, annualReturn, years);
  return {
    summary: {
      "SIP invested": monthly * Math.round(years * 12),
      "SIP value": sip.futureValue ?? 0,
      "Lumpsum invested": principal,
      "Lumpsum value": lump.futureValue ?? 0,
      "Illustrated difference": Math.abs((sip.futureValue ?? 0) - (lump.futureValue ?? 0))
    },
    schedule: [...sip.schedule, ...lump.schedule],
    chart: [{ label: "SIP", value: sip.futureValue ?? 0 }, { label: "Lumpsum", value: lump.futureValue ?? 0 }],
    futureValue: Math.max(sip.futureValue ?? 0, lump.futureValue ?? 0)
  };
}

function irr(raw: string): CalculatorResult {
  const cashflows = raw.split(",").map((item) => Number(item.trim())).filter(Number.isFinite);
  const schedule = cashflows.map((cashflow, index) => ({ period: index, cashflow }));
  const chart = cashflows.map((cashflow, index) => ({ label: String(index), value: cashflow }));
  return rateResult("IRR", cashflows, cashflows.map((_, index) => index), schedule, chart, validateCashflows(cashflows));
}

function xirr(raw: string): CalculatorResult {
  const { entries, error } = parseDatedCashflows(raw);
  const cashflows = entries.map((entry) => entry.amount);
  const schedule = entries.map((entry) => ({ date: entry.label, cashflow: entry.amount }));
  const chart = entries.map((entry) => ({ label: entry.label, value: entry.amount }));
  const times = entries.map((entry) => (entry.day - entries[0].day) / 365);
  const invalid = error || validateCashflows(cashflows) || (times[times.length - 1] === 0 ? CASHFLOW_DATE_MESSAGE : "");
  return rateResult("XIRR", cashflows, times, schedule, chart, invalid);
}

export interface DatedCashflow {
  /** Whole days since 1 January 1970. */
  day: number;
  iso: string;
  label: string;
  amount: number;
}

/** Reads one payment per line as "DD-MM-YYYY, amount" and returns the payments in date order. */
export function parseDatedCashflows(raw: string): { entries: DatedCashflow[]; error: string } {
  const entries: DatedCashflow[] = [];
  for (const line of raw.split(/\r?\n/).map((item) => item.trim()).filter(Boolean)) {
    const match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\s*[,;\s]\s*(-?)\s*([\d,]*\.?\d+)$/.exec(line);
    const problem = `Check this line: ${line}. Use DD-MM-YYYY, then a comma and the amount.`;
    if (!match) return { entries: sortByDay(entries), error: problem };
    const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const time = Date.UTC(year, month - 1, day);
    const parsed = new Date(time);
    const amount = Number(match[5].replace(/,/g, "")) * (match[4] ? -1 : 1);
    if (year < 1900 || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day || !Number.isFinite(amount)) {
      return { entries: sortByDay(entries), error: problem };
    }
    const iso = parsed.toISOString().slice(0, 10);
    entries.push({ day: time / 86400000, iso, label: iso.split("-").reverse().join("-"), amount });
  }
  return { entries: sortByDay(entries), error: "" };
}

function sortByDay(entries: DatedCashflow[]) {
  return [...entries].sort((a, b) => a.day - b.day);
}

function rateResult(label: string, cashflows: number[], times: number[], schedule: Row[], chart: CalculatorResult["chart"], invalid: string): CalculatorResult {
  const solved = invalid ? undefined : solveRate(cashflows, times);
  const error = invalid || (solved === undefined ? RATE_FAILURE_MESSAGE : "");
  if (error || solved === undefined) return { summary: { [label]: error, "Cashflows": cashflows.length }, schedule, chart, error };
  return { summary: { [label]: solved * 100, "Cashflows": cashflows.length }, schedule, chart, rate: solved * 100 };
}

function solveRate(cashflows: number[], times: number[]): number | undefined {
  const valueAt = (rate: number) => cashflows.reduce((sum, cashflow, index) => sum + cashflow / (1 + rate) ** times[index], 0);
  const scale = Math.max(1, cashflows.reduce((sum, cashflow) => sum + Math.abs(cashflow), 0));
  const reliable = (rate: number) => Number.isFinite(rate) && Math.abs(valueAt(rate)) / scale <= 1e-7;

  let rate = 0.1;
  for (let i = 0; i < 60; i += 1) {
    const slope = cashflows.reduce((sum, cashflow, index) => sum - (times[index] * cashflow) / (1 + rate) ** (times[index] + 1), 0);
    if (Math.abs(slope) < 1e-9) break;
    const next = rate - valueAt(rate) / slope;
    if (!Number.isFinite(next) || next <= -0.999999) {
      rate = Number.NaN;
      break;
    }
    const settled = Math.abs(next - rate) < 1e-10;
    rate = next;
    if (settled) break;
  }
  if (reliable(rate)) return rate;

  // Newton's method left the valid range: look for a sign change, then halve it.
  const edges = [-0.99, -0.9, -0.75, -0.5, -0.25, 0, 0.1, 0.25, 0.5, 1, 2, 5, 10, 100, 1000];
  for (let i = 0; i < edges.length - 1; i += 1) {
    let low = edges[i];
    let high = edges[i + 1];
    if (valueAt(low) * valueAt(high) > 0) continue;
    for (let step = 0; step < 200; step += 1) {
      const middle = (low + high) / 2;
      if (valueAt(low) * valueAt(middle) <= 0) high = middle;
      else low = middle;
    }
    const middle = (low + high) / 2;
    if (reliable(middle)) return middle;
  }
  return undefined;
}

function validateCashflows(cashflows: number[]) {
  if (cashflows.length < 2) return "Enter at least two valid cashflow entries.";
  if (!cashflows.some((cashflow) => cashflow < 0) || !cashflows.some((cashflow) => cashflow > 0)) return CASHFLOW_SIGN_MESSAGE;
  return "";
}

function withSchedule(label: string, count: number, build: (period: number) => Row, summary: Record<string, number | string>, futureValue: number): CalculatorResult {
  const schedule = Array.from({ length: count }, (_, index) => build(index + 1));
  return { ...pack(schedule, summary, futureValue), chart: schedule.filter((_, index) => index % Math.max(1, Math.floor(count / 12)) === 0).map((row) => ({ label: `${label} ${row.period}`, value: Number(row.value) })) };
}

function pack(schedule: Row[], summary: Record<string, number | string>, futureValue: number): CalculatorResult {
  return { summary, schedule, chart: schedule.map((row) => ({ label: String(row.period), value: Number(row.value) || 0 })), futureValue };
}
