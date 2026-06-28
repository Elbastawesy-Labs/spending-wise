export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Category {
  id: number;
  name: string;
  color: string;
  icon?: string | null;
  expenses_count?: number;
}

export interface Currency {
  id: number;
  code: string;
  name: string;
  symbol: string;
  accounts_count?: number;
  gold_safes_count?: number;
}

export interface Account {
  id: number;
  currency_id: number;
  currency?: Currency;
  name: string;
  bank_name?: string | null;
  balance: string;
}

export interface GoldSafe {
  id: number;
  currency_id: number;
  currency?: Currency;
  name: string;
  grams: string;
  price_per_gram: string;
  karat?: number | null;
  value: number;
}

export interface NetWorth {
  by_currency: {
    currency: Currency;
    cash: number;
    gold_value: number;
    total: number;
    accounts_count: number;
  }[];
  gold_grams_total: number;
  accounts_total: number;
  gold_safes_total: number;
}

export interface Expense {
  id: number;
  category_id: number | null;
  category?: Category | null;
  account_id: number | null;
  account?: Account | null;
  amount: string;
  description: string;
  date: string;
  notes?: string | null;
}

export interface Salary {
  id: number;
  account_id: number;
  account?: Account | null;
  name: string;
  amount: string;
  day_of_month: number;
  start_date: string;
  active: boolean;
  last_posted_month: string | null;
}

export interface Income {
  id: number;
  account_id: number | null;
  account?: Account | null;
  salary_id: number | null;
  amount: string;
  description: string;
  date: string;
}

export interface WishlistItem {
  id: number;
  currency_id: number;
  currency?: Currency;
  name: string;
  image_url: string | null;
  price: string;
  monthly_saving: string;
  saved_amount: string;
  remaining: number;
  percent: number;
  months_needed: number | null;
  target_date: string | null;
  is_reached: boolean;
}

export interface Installment {
  id: number;
  account_id: number;
  account?: Account | null;
  name: string;
  total_amount: string;
  months_count: number;
  monthly_amount: string;
  paid_count: number;
  start_date: string;
  paid_amount: number;
  remaining_amount: number;
  months_left: number;
  percent: number;
  is_complete: boolean;
  next_due_date: string | null;
}

export interface Budget {
  id: number;
  category_id: number | null;
  category?: Category | null;
  amount: number;
  spent: number;
  remaining: number;
  percent: number;
}

export interface DashboardData {
  summary: {
    this_month: number;
    last_month: number;
    change_percent: number | null;
    total_all_time: number;
    count_this_month: number;
    avg_per_day: number;
  };
  monthly_trend: { month: string; total: number }[];
  category_breakdown: { name: string; color: string; total: number }[];
  daily_this_month: { day: string; total: number }[];
  recent: Expense[];
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}
