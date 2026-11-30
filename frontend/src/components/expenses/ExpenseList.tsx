import React, { useState } from "react";
import expenseService from "../../services/expenseService";
import type { Expense } from "../../types/expense";
import type { MemberBalance } from "../../types/balance";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";
import { useAuth } from "../../context/AuthContext";

interface ExpenseListProps {
  expenses: Expense[];
  members: MemberBalance[];
  onExpenseDeleted: () => void;
  onEditExpense: (expense: Expense) => void;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  members,
  onExpenseDeleted,
  onEditExpense,
}) => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const getPayerName = (payerId: number) => {
    if (payerId === user?.id) return "You";
    const member = members.find((m) => m.user_id === payerId);
    return member ? member.name : `User #${payerId}`;
  };

  const handleDelete = async (expenseId: number, paidBy: number) => {
    if (paidBy !== user?.id) {
      alert("Only the payer can delete this expense.");
      return;
    }

    if (!confirm("Are you sure you want to delete this expense? This will update group balances.")) {
      return;
    }

    try {
      await expenseService.deleteExpense(expenseId);
      onExpenseDeleted();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        alert(axiosErr.response?.data?.detail || "Failed to delete expense.");
      } else {
        alert("Error connecting to server.");
      }
    }
  };

  const categories = Array.from(
    new Set(expenses.map((e) => e.category).filter(Boolean))
  ) as string[];

  const filteredExpenses = expenses.filter((e) => {
    const matchesSearch = e.description
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-4">
      {/* Search and Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Search expenses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
          <svg
            className="w-4 h-4 text-slate-400 absolute left-3 top-2.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        {categories.length > 0 && (
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Expense List Table/Rows */}
      {filteredExpenses.length === 0 ? (
        <div className="text-center py-10 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
          <p className="text-sm text-slate-500 font-medium">No expenses found</p>
          <p className="text-xs text-slate-400 mt-1">
            {expenses.length === 0
              ? "Click 'Add Expense' above to record the first shared bill."
              : "Try adjusting your search or category filter."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredExpenses.map((expense) => {
            const isPayer = expense.paid_by === user?.id;

            return (
              <div
                key={expense.id}
                className="py-3.5 flex items-center justify-between hover:bg-slate-50/80 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0">
                    {expense.category ? expense.category[0].toUpperCase() : "$"}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      {expense.description}
                    </h4>
                    <div className="flex items-center space-x-2 text-xs text-slate-500 mt-0.5">
                      <span>{formatDate(expense.expense_date)}</span>
                      <span>•</span>
                      <span>
                        Paid by{" "}
                        <strong className="text-slate-700 font-semibold">
                          {getPayerName(expense.paid_by)}
                        </strong>
                      </span>
                      {expense.category && (
                        <>
                          <span>•</span>
                          <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[11px]">
                            {expense.category}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <span className="text-base font-bold text-slate-900 block">
                      {formatCurrency(expense.amount)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {isPayer ? "you paid" : "total expense"}
                    </span>
                  </div>

                  {isPayer && (
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => onEditExpense(expense)}
                        title="Edit expense"
                        className="text-slate-400 hover:text-blue-600 p-1.5 rounded-md hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDelete(expense.id, expense.paid_by)}
                        title="Delete expense"
                        className="text-slate-400 hover:text-red-600 p-1.5 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ExpenseList;
