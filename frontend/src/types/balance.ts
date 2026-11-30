export interface MemberBalance {
  user_id: number;
  name: string;
  net_balance: string | number;
}

export interface GroupBalanceResponse {
  group_id: number;
  balances: MemberBalance[];
}

export interface BalanceSummaryResponse {
  you_are_owed: string | number;
  you_owe: string | number;
  net_balance: string | number;
}

export interface SettlementCreate {
  group_id: number;
  paid_to: number;
  amount: string | number;
}

export interface SettlementResponse {
  id: number;
  group_id: number;
  paid_by: number;
  paid_to: number;
  amount: string | number;
  created_at: string;
}

export interface SettlementSuggestion {
  from_user_id: number;
  from_user_name: string;
  to_user_id: number;
  to_user_name: string;
  amount: string | number;
}

export interface SettlementHistoryItem {
  id: number;
  group_id: number;
  group_name: string;
  paid_by: number;
  paid_by_name: string;
  paid_to: number;
  paid_to_name: string;
  amount: string | number;
  created_at: string;
}
