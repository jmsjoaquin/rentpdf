import type { ApplicationResult, Frequency } from "./types";

const MULTIPLIERS: Record<string, number> = {
  weekly: 52,
  fortnightly: 26,
  monthly: 12,
  annual: 1,
};

export function recalculateResult(result: ApplicationResult): ApplicationResult {
  const totalApplicantIncome = result.applicants.reduce((sum, applicant) => {
    return sum + (applicant.income?.annualized_net_income || 0);
  }, 0);
  const otherIncomes = result.other_incomes.map((income) => ({
    ...income,
    annualized_amount: annualize(income.amount, income.frequency),
  }));
  const totalOtherIncome = otherIncomes.reduce((sum, income) => sum + (income.annualized_amount || 0), 0);
  const totalHouseholdIncome = roundMoney(totalApplicantIncome + totalOtherIncome);
  const weeklyIncome = roundMoney(totalHouseholdIncome / 52);
  const weeklyRent = weeklyAmount(result.application.rent.amount, result.application.rent.frequency);
  const percentage = weeklyRent && weeklyIncome ? Math.round((weeklyRent / weeklyIncome) * 100) : 0;
  const status = !weeklyRent || !weeklyIncome ? "unknown" : percentage <= 33 ? "within_threshold" : "above_threshold";

  return {
    ...result,
    other_incomes: otherIncomes,
    totals: {
      total_household_income: totalHouseholdIncome,
      weekly_income: weeklyIncome,
    },
    affordability: {
      ...result.affordability,
      weekly_rent: weeklyRent,
      percentage,
      status,
    },
  };
}

export function annualize(amount: number | null, frequency: Frequency) {
  if (amount == null || !frequency || frequency === "unknown") return null;
  const multiplier = MULTIPLIERS[frequency];
  if (!multiplier) return null;
  return roundMoney(amount * multiplier);
}

export function weeklyAmount(amount: number | null, frequency: Frequency) {
  if (amount == null) return null;
  if (frequency === "fortnightly") return roundMoney(amount / 2);
  if (frequency === "monthly") return roundMoney((amount * 12) / 52);
  if (frequency === "annual") return roundMoney(amount / 52);
  return amount;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}
