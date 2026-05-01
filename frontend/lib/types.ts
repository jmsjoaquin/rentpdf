export type Frequency = "weekly" | "fortnightly" | "monthly" | "annual" | "unknown" | null;

export type ApplicationResult = {
  application: {
    property_address: string | null;
    rent: {
      amount: number | null;
      frequency: Frequency;
    };
    lease_term: string | null;
    lease_start_date: string | null;
    inspected: string | null;
    relationship: string | null;
    other_adult_occupants: string | null;
    child_occupants: string | null;
    pets: string | null;
    tica_status: string | null;
    rental_history?: string | null;
    rental_reference_status?: string | null;
    biography?: string | null;
    stated_total_household_income?: number | null;
    stated_affordability_percentage?: number | null;
    stated_income_sources?: OtherIncome[];
  };
  applicants: Applicant[];
  other_incomes: OtherIncome[];
  totals: {
    total_household_income: number;
    weekly_income: number;
  };
  affordability: {
    percentage: number;
    status: "within_threshold" | "above_threshold" | "unknown";
    weekly_rent?: number | null;
  };
  structured_data: {
    table: {
      headers: string[];
      rows: Array<Array<string | number | null>>;
    };
  };
  summary: string;
  warnings: string[];
};

export type Applicant = {
  name: string;
  age: string | null;
  employment: {
    confirmed: string | null;
    company: string | null;
    position: string | null;
    type: string | null;
    length: string | null;
  };
  annual_salary_reference?: number | null;
  stated_annual_salary_reference?: number | null;
  income?: {
    net_pay_amount: number;
    raw_detected_value: number | null;
    frequency: Frequency;
    annualized_net_income: number;
    income_source: string;
    selected_payslip_reference: string | null;
    annual_salary_reference: number | null;
    confidence: string;
  } | null;
};

export type OtherIncome = {
  label: string;
  amount: number;
  frequency: Frequency;
  annualized_amount: number | null;
};
