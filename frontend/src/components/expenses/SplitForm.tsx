import React from "react";
import type { SplitType, ExpenseSplitCreate } from "../../types/expense";
import type { MemberBalance } from "../../types/balance";
import { formatCurrency } from "../../utils/formatCurrency";

interface SplitFormProps {
  totalAmount: number;
  members: MemberBalance[];
  selectedUserIds: number[];
  splitType: SplitType;
  splits: ExpenseSplitCreate[];
  onSplitsChange: (newSplits: ExpenseSplitCreate[]) => void;
  onSelectedUsersChange: (ids: number[]) => void;
}

export const SplitForm: React.FC<SplitFormProps> = ({
  totalAmount,
  members,
  selectedUserIds,
  splitType,
  splits,
  onSplitsChange,
  onSelectedUsersChange,
}) => {
  const toggleUser = (userId: number) => {
    let updatedUsers: number[];
    if (selectedUserIds.includes(userId)) {
      if (selectedUserIds.length === 1) {
        alert("At least one person must be selected for the split.");
        return;
      }
      updatedUsers = selectedUserIds.filter((id) => id !== userId);
    } else {
      updatedUsers = [...selectedUserIds, userId];
    }
    onSelectedUsersChange(updatedUsers);

    // Initialize/rebuild splits array based on new users
    if (splitType === "equal") {
      onSplitsChange(updatedUsers.map((uid) => ({ user_id: uid })));
    } else if (splitType === "exact") {
      const share = updatedUsers.length > 0 ? (totalAmount / updatedUsers.length).toFixed(2) : "0";
      onSplitsChange(
        updatedUsers.map((uid) => {
          const existing = splits.find((s) => s.user_id === uid);
          return {
            user_id: uid,
            amount: existing?.amount !== undefined ? existing.amount : share,
          };
        })
      );
    } else if (splitType === "percentage") {
      const pct = updatedUsers.length > 0 ? (100 / updatedUsers.length).toFixed(2) : "0";
      onSplitsChange(
        updatedUsers.map((uid) => {
          const existing = splits.find((s) => s.user_id === uid);
          return {
            user_id: uid,
            percentage: existing?.percentage !== undefined ? existing.percentage : pct,
          };
        })
      );
    }
  };

  const handleAmountChange = (userId: number, value: string) => {
    const updated = splits.map((s) =>
      s.user_id === userId ? { ...s, amount: value } : s
    );
    onSplitsChange(updated);
  };

  const handlePercentageChange = (userId: number, value: string) => {
    const updated = splits.map((s) =>
      s.user_id === userId ? { ...s, percentage: value } : s
    );
    onSplitsChange(updated);
  };

  // Calculate sum for exact
  const exactSum = splits.reduce((sum, s) => {
    const val = parseFloat(String(s.amount || 0));
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  // Calculate sum for percentage
  const percentageSum = splits.reduce((sum, s) => {
    const val = parseFloat(String(s.percentage || 0));
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const exactRemaining = (totalAmount - exactSum).toFixed(2);
  const percentageRemaining = (100 - percentageSum).toFixed(2);

  return (
    <div className="space-y-4 pt-2">
      <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
        Select Participants & Shares
      </div>

      <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
        {members.map((m) => {
          const isSelected = selectedUserIds.includes(m.user_id);
          const currentSplit = splits.find((s) => s.user_id === m.user_id);

          return (
            <div
              key={m.user_id}
              className={`flex items-center justify-between p-2 rounded-lg bg-white border transition-colors ${
                isSelected ? "border-blue-200 shadow-xs" : "border-slate-200 opacity-60"
              }`}
            >
              <label className="flex items-center space-x-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleUser(m.user_id)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-800">{m.name}</span>
              </label>

              {/* Dynamic split input fields */}
              {isSelected && (
                <div className="flex items-center space-x-2">
                  {splitType === "equal" && (
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                      {formatCurrency(
                        selectedUserIds.length > 0 ? totalAmount / selectedUserIds.length : 0
                      )}
                    </span>
                  )}

                  {splitType === "exact" && (
                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-slate-500">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={currentSplit?.amount != null ? currentSplit.amount : ""}
                        onChange={(e) => handleAmountChange(m.user_id, e.target.value)}
                        placeholder="0.00"
                        className="w-20 px-2 py-1 text-xs border border-slate-300 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
                      />
                    </div>
                  )}

                  {splitType === "percentage" && (
                    <div className="flex items-center space-x-1">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={currentSplit?.percentage != null ? currentSplit.percentage : ""}
                        onChange={(e) => handlePercentageChange(m.user_id, e.target.value)}
                        placeholder="0"
                        className="w-16 px-2 py-1 text-xs border border-slate-300 rounded text-right focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
                      />
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Validation status feedback */}
      {splitType === "exact" && (
        <div
          className={`text-xs p-2 rounded-lg flex justify-between font-medium ${
            Math.abs(parseFloat(exactRemaining)) < 0.01
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-amber-50 text-amber-700 border border-amber-200"
          }`}
        >
          <span>Total allocated: ${exactSum.toFixed(2)} / ${totalAmount.toFixed(2)}</span>
          <span>
            {Math.abs(parseFloat(exactRemaining)) < 0.01
              ? "✓ Perfectly balanced"
              : `Remaining: $${exactRemaining}`}
          </span>
        </div>
      )}

      {splitType === "percentage" && (
        <div
          className={`text-xs p-2 rounded-lg flex justify-between font-medium ${
            Math.abs(parseFloat(percentageRemaining)) < 0.01
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-amber-50 text-amber-700 border border-amber-200"
          }`}
        >
          <span>Total allocated: {percentageSum.toFixed(1)}% / 100%</span>
          <span>
            {Math.abs(parseFloat(percentageRemaining)) < 0.01
              ? "✓ Exactly 100%"
              : `Remaining: ${percentageRemaining}%`}
          </span>
        </div>
      )}
    </div>
  );
};

export default SplitForm;
