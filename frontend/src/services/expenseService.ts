import api from "./api";
import type { Expense, ExpenseCreate } from "../types/expense";

export const expenseService = {
  async createExpense(data: ExpenseCreate): Promise<Expense> {
    const response = await api.post<Expense>("/expenses/", data);
    return response.data;
  },

  async getGroupExpenses(groupId: number): Promise<Expense[]> {
    const response = await api.get<Expense[]>(`/expenses/group/${groupId}`);
    return response.data;
  },

  async getExpense(expenseId: number): Promise<Expense> {
    const response = await api.get<Expense>(`/expenses/${expenseId}`);
    return response.data;
  },

  async updateExpense(expenseId: number, data: ExpenseCreate): Promise<Expense> {
    const response = await api.put<Expense>(`/expenses/${expenseId}`, data);
    return response.data;
  },

  async deleteExpense(expenseId: number): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/expenses/${expenseId}`
    );
    return response.data;
  },
};

export default expenseService;
