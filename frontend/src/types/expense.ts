export type SplitType = "equal" | "exact" | "percentage";

export interface ExpenseSplitCreate {
  user_id: number;
  amount?: number | string | null;
  percentage?: number | string | null;
}

export interface ExpenseCreate {
  group_id: number;
  description: string;
  amount: number | string;
  category?: string | null;
  expense_date: string;
  split_type: SplitType;
  splits: ExpenseSplitCreate[];
}

export interface Expense {
  id: number;
  group_id: number;
  paid_by: number;
  description: string;
  amount: string | number;
  category: string | null;
  expense_date: string;
  created_at: string;
  split_type?: SplitType;
}
