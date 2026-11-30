import React, { useState } from "react";
import expenseService from "../../services/expenseService";
import ErrorMessage from "../ErrorMessage";
import SplitForm from "./SplitForm";
import type { Expense, ExpenseCreate, SplitType, ExpenseSplitCreate } from "../../types/expense";
import type { MemberBalance } from "../../types/balance";

interface ExpenseFormProps {
  groupId: number;
  members: MemberBalance[];
  existingExpense?: Expense | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const CATEGORIES = [
  "Food & Drinks",
  "Groceries",
  "Graduation & Events",
  "Transportation",
  "Housing & Rent",
  "Utilities",
  "Entertainment",
  "Shopping",
  "Travel",
  "Other",
];

export const ExpenseForm: React.FC<ExpenseFormProps> = ({
  groupId,
  members,
  existingExpense,
  onSuccess,
  onCancel,
}) => {
  const [description, setDescription] = useState(existingExpense?.description || "");
  const [amount, setAmount] = useState<string>(existingExpense ? String(existingExpense.amount) : "");
  const [category, setCategory] = useState<string>(existingExpense?.category || "Food & Drinks");
  const [expenseDate, setExpenseDate] = useState<string>(
    existingExpense?.expense_date
      ? new Date(existingExpense.expense_date).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16)
  );
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>(
    members.map((m) => m.user_id)
  );
  const [splits, setSplits] = useState<ExpenseSplitCreate[]>(
    members.map((m) => ({ user_id: m.user_id }))
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSplitTypeChange = (newType: SplitType) => {
    setSplitType(newType);
    const numAmount = parseFloat(amount) || 0;
    if (newType === "equal") {
      setSplits(selectedUserIds.map((uid) => ({ user_id: uid })));
    } else if (newType === "exact") {
      const share = selectedUserIds.length > 0 ? (numAmount / selectedUserIds.length).toFixed(2) : "0";
      setSplits(selectedUserIds.map((uid) => ({ user_id: uid, amount: share })));
    } else if (newType === "percentage") {
      const pct = selectedUserIds.length > 0 ? (100 / selectedUserIds.length).toFixed(2) : "0";
      setSplits(selectedUserIds.map((uid) => ({ user_id: uid, percentage: pct })));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    if (!description.trim() || description.trim().length < 2) {
      setError("Description must be at least 2 characters.");
      return;
    }

    if (selectedUserIds.length === 0) {
      setError("Please select at least one participant for this expense.");
      return;
    }

    // Build payload according to splitType
    let formattedSplits: ExpenseSplitCreate[] = [];

    if (splitType === "equal") {
      // Backend requirement: "Equal splits do not require amounts or percentages"
      formattedSplits = selectedUserIds.map((uid) => ({
        user_id: uid,
      }));
    } else if (splitType === "exact") {
      const exactSum = splits
        .filter((s) => selectedUserIds.includes(s.user_id))
        .reduce((sum, s) => sum + (parseFloat(String(s.amount || 0)) || 0), 0);

      if (Math.abs(exactSum - numAmount) > 0.01) {
        setError(`Exact splits sum ($${exactSum.toFixed(2)}) must equal the total amount ($${numAmount.toFixed(2)}).`);
        return;
      }

      formattedSplits = selectedUserIds.map((uid) => {
        const item = splits.find((s) => s.user_id === uid);
        return {
          user_id: uid,
          amount: parseFloat(String(item?.amount || 0)),
        };
      });
    } else if (splitType === "percentage") {
      const pctSum = splits
        .filter((s) => selectedUserIds.includes(s.user_id))
        .reduce((sum, s) => sum + (parseFloat(String(s.percentage || 0)) || 0), 0);

      if (Math.abs(pctSum - 100) > 0.01) {
        setError(`Percentage splits must add up to exactly 100% (currently ${pctSum.toFixed(1)}%).`);
        return;
      }

      formattedSplits = selectedUserIds.map((uid) => {
        const item = splits.find((s) => s.user_id === uid);
        return {
          user_id: uid,
          percentage: parseFloat(String(item?.percentage || 0)),
        };
      });
    }

    const payload: ExpenseCreate = {
      group_id: groupId,
      description: description.trim(),
      amount: numAmount,
      category: category || null,
      expense_date: new Date(expenseDate).toISOString(),
      split_type: splitType,
      splits: formattedSplits,
    };

    try {
      setSubmitting(true);
      if (existingExpense) {
        await expenseService.updateExpense(existingExpense.id, payload);
      } else {
        await expenseService.createExpense(payload);
      }
      onSuccess();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        setError(axiosErr.response?.data?.detail || "Failed to save expense.");
      } else {
        setError("Network error while saving expense.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-xl shadow-lg border border-slate-200 max-w-lg w-full p-6 my-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-slate-900">
            {existingExpense ? "Edit Expense" : "Add an Expense"}
          </h3>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg text-lg"
          >
            ✕
          </button>
        </div>

        {error && <ErrorMessage message={error} className="mb-4" />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Dinner, Grocery run, Uber ride"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount ($) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold text-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <span className="text-[10px] text-slate-400">Choose or type custom</span>
              </div>
              <input
                type="text"
                list="category-options"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Graduation, Dinner, Rent"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
              />
              <datalist id="category-options">
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {["Food & Drinks", "Graduation & Events", "Groceries", "Travel"].map((pill) => (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setCategory(pill)}
                    className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                      category === pill
                        ? "bg-blue-50 border-blue-400 text-blue-700 font-medium"
                        : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {pill}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Split Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Split Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(["equal", "exact", "percentage"] as SplitType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleSplitTypeChange(type)}
                  className={`py-2 text-xs font-semibold rounded-lg capitalize border transition-all cursor-pointer ${
                    splitType === type
                      ? "bg-blue-50 border-blue-600 text-blue-600"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {type === "equal" && "Equally"}
                  {type === "exact" && "Exact Amounts"}
                  {type === "percentage" && "Percentages"}
                </button>
              ))}
            </div>
          </div>

          {/* Split Breakdown */}
          <SplitForm
            totalAmount={parseFloat(amount) || 0}
            members={members}
            selectedUserIds={selectedUserIds}
            splitType={splitType}
            splits={splits}
            onSplitsChange={setSplits}
            onSelectedUsersChange={setSelectedUserIds}
          />

          <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg border border-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
            >
              {submitting
                ? "Saving..."
                : existingExpense
                ? "Update Expense"
                : "Save Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ExpenseForm;
