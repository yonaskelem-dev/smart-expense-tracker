import api from "./api";
import type { GroupBalanceResponse, BalanceSummaryResponse } from "../types/balance";

export const balanceService = {
  async getGroupBalances(groupId: number): Promise<GroupBalanceResponse> {
    const response = await api.get<GroupBalanceResponse>(
      `/balances/group/${groupId}`
    );
    return response.data;
  },

  async getBalanceSummary(): Promise<BalanceSummaryResponse> {
    const response = await api.get<BalanceSummaryResponse>("/balances/summary");
    return response.data;
  },
};

export default balanceService;
