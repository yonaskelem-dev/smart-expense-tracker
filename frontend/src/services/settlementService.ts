import api from "./api";
import type {
  SettlementCreate,
  SettlementResponse,
  SettlementSuggestion,
  SettlementHistoryItem,
} from "../types/balance";

export const settlementService = {
  async getSettlementSuggestions(
    groupId: number
  ): Promise<SettlementSuggestion[]> {
    const response = await api.get<SettlementSuggestion[]>(
      `/settlements/suggestions/${groupId}`
    );
    return response.data;
  },

  async recordSettlement(data: SettlementCreate): Promise<SettlementResponse> {
    const response = await api.post<SettlementResponse>("/settlements/", data);
    return response.data;
  },

  async getMySettlements(): Promise<SettlementHistoryItem[]> {
    const response = await api.get<SettlementHistoryItem[]>("/settlements/my");
    return response.data;
  },
};

export default settlementService;
