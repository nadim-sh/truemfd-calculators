import { EngineName } from "../calculators/types";
import { CalculatorResult, parseDatedCashflows } from "./financialEngine";

type Input = Record<string, number | string>;
type ApiResult = {
  calculator: string;
  result: Record<string, number | string>;
  schedule: Record<string, number | string>[];
  chart: { label: string; value: number }[];
};

const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000");

const endpoints: Record<EngineName, string> = {
  standardSip: "standard-sip",
  stepUpSip: "step-up-sip",
  lumpsum: "lumpsum",
  goalSip: "goal-sip",
  swp: "swp",
  ppf: "ppf",
  sipVsLumpsum: "sip-vs-lumpsum",
  xirr: "xirr",
  irr: "irr"
};

const summaryLabels: Record<string, string> = {
  corpus_remaining: "Corpus remaining",
  extra_gain_vs_flat_sip: "Extra gain vs Flat SIP",
  extra_invested_vs_flat_sip: "Extra invested vs Flat SIP",
  final_monthly_sip: "Final monthly SIP",
  future_value: "Future value",
  gain: "Estimated gain",
  goal_amount: "Goal amount",
  illustrated_difference: "Illustrated difference",
  interest: "Interest earned",
  lumpsum_invested: "Lumpsum invested",
  lumpsum_value: "Lumpsum value",
  maturity_value: "Maturity value",
  monthly_sip_required: "Monthly SIP required",
  rate: "Rate",
  sip_invested: "SIP invested",
  sip_value: "SIP value",
  starting_corpus: "Starting corpus",
  total_investment: "Total investment",
  total_withdrawal: "Total withdrawal",
  years: "Years"
};

export async function runCalculatorApi(engine: EngineName, input: Input): Promise<CalculatorResult> {
  const response = await fetch(`${API_BASE_URL}/api/v1/calculators/${endpoints[engine]}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(toPayload(engine, input))
  }).catch(() => {
    throw new Error("The checking service didn't answer");
  });

  if (!response.ok) {
    throw new Error(await errorMessage(response));
  }

  return fromApiResult(await response.json());
}

function toPayload(engine: EngineName, input: Input) {
  const n = (key: string) => Number(input[key] || 0);
  switch (engine) {
    case "standardSip":
      return { monthly_investment: n("monthlyInvestment"), annual_return: n("annualReturn"), years: n("years") };
    case "stepUpSip":
      return {
        monthly_investment: n("monthlyInvestment"),
        annual_return: n("annualReturn"),
        years: n("years"),
        annual_increase: n("annualIncrease"),
        step_up_type: String(input.stepUpType ?? "percentage"),
        annual_step_up_amount: n("annualStepUpAmount")
      };
    case "lumpsum":
      return { principal: n("principal"), annual_return: n("annualReturn"), years: n("years") };
    case "goalSip":
      return { goal_amount: n("goalAmount"), annual_return: n("annualReturn"), years: n("years") };
    case "swp":
      return { corpus: n("corpus"), monthly_withdrawal: n("monthlyWithdrawal"), annual_return: n("annualReturn"), years: n("years") };
    case "ppf":
      return { yearly_investment: n("yearlyInvestment"), annual_return: n("annualReturn"), years: n("years") };
    case "sipVsLumpsum":
      return { monthly_investment: n("monthlyInvestment"), principal: n("principal"), annual_return: n("annualReturn"), years: n("years") };
    case "xirr":
      return { cashflows: parseDatedCashflows(String(input.datedCashflows ?? "")).entries.map(({ iso, amount }) => ({ date: iso, amount })) };
    case "irr":
      return { cashflows: String(input.cashflows ?? "").split(",").map((item) => Number(item.trim())).filter(Number.isFinite) };
  }
}

function fromApiResult(apiResult: ApiResult): CalculatorResult {
  const summary = Object.fromEntries(
    Object.entries(apiResult.result).map(([key, value]) => [summaryLabel(apiResult.calculator, key), value])
  );

  return {
    summary,
    schedule: apiResult.schedule.map((row) => normalizeScheduleRow(apiResult.calculator, row)),
    chart: apiResult.chart,
    futureValue: pickFutureValue(summary),
    rate: pickRate(summary)
  };
}

function normalizeScheduleRow(calculator: string, row: Record<string, number | string>) {
  if (calculator !== "step-up-sip") return row;
  return {
    Year: row.period,
    "Monthly SIP": row.monthly_sip ?? row["Monthly SIP"],
    "Annual investment": row.annual_investment ?? row["Annual investment"],
    "Cumulative invested": row.cumulative_invested ?? row.invested ?? row["Cumulative invested"],
    "Portfolio value": row.value,
    Gain: row.gain
  };
}

async function errorMessage(response: Response) {
  try {
    const body = await response.json();
    const detail = Array.isArray(body.detail) ? body.detail[0]?.msg : body.detail;
    return detail ? `API validation failed: ${detail}` : `Calculator API returned ${response.status}`;
  } catch {
    return `Calculator API returned ${response.status}`;
  }
}

function summaryLabel(calculator: string, key: string) {
  if (key === "rate" && calculator === "xirr") return "XIRR";
  if (key === "rate" && calculator === "irr") return "IRR";
  return summaryLabels[key] ?? titleize(key);
}

// Render hands over the service's bare name ("truemfd-calculators-api"), which only works inside
// Render. A visitor's browser needs the public address.
export function normalizeBaseUrl(url: string) {
  if (url.startsWith("http")) return url.replace(/\/$/, "");
  const host = url.replace(/\/$/, "");
  return `https://${host.includes(".") ? host : `${host}.onrender.com`}`;
}

function pickFutureValue(summary: Record<string, number | string>) {
  const value = summary["Future value"] ?? summary["Maturity value"] ?? summary["Corpus remaining"];
  return typeof value === "number" ? value : undefined;
}

function pickRate(summary: Record<string, number | string>) {
  const value = summary.Rate ?? summary.IRR ?? summary.XIRR;
  return typeof value === "number" ? value : undefined;
}

function titleize(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
