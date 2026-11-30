import React from "react";
import type { BalanceSummaryResponse, SettlementSuggestion } from "../../types/balance";
import { formatCurrency } from "../../utils/formatCurrency";

interface BalanceSummaryProps {
  summary: BalanceSummaryResponse | null;
  suggestions: SettlementSuggestion[];
  currentUserId?: number;
  onSettleUp: (suggestion: SettlementSuggestion) => void;
}

export const BalanceSummary: React.FC<BalanceSummaryProps> = ({
  summary,
  suggestions,
  currentUserId,
  onSettleUp,
}) => {
  const netBalance = parseFloat(String(summary?.net_balance || 0));

  // People who owe current user (to_user_id === currentUserId)
  const peopleWhoOweMe = suggestions.filter(
    (s) => s.to_user_id === currentUserId
  );

  // People current user owes (from_user_id === currentUserId)
  const peopleIOwe = suggestions.filter(
    (s) => s.from_user_id === currentUserId
  );

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex justify-between items-start pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Your Balances</h2>
            <p className="text-xs text-slate-400 mt-0.5">Overall debt breakdown</p>
          </div>
          <div className="text-right">
            <span className="block text-[10px] text-slate-400 uppercase font-semibold">
              {netBalance > 0
                ? "You get back"
                : netBalance < 0
                ? "You owe overall"
                : "Status"}
            </span>
            <span
              className={`text-lg font-bold ${
                netBalance > 0
                  ? "text-green-600"
                  : netBalance < 0
                  ? "text-red-600"
                  : "text-slate-600"
              }`}
            >
              {netBalance > 0
                ? `+${formatCurrency(netBalance)}`
                : netBalance < 0
                ? formatCurrency(Math.abs(netBalance))
                : "All Settled"}
            </span>
          </div>
        </div>

        {/* Section 1: You are owed */}
        <div className="mt-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs uppercase font-bold tracking-wider text-green-700">
              You are owed
            </span>
            <span className="text-xs font-semibold text-green-600">
              {formatCurrency(summary?.you_are_owed)}
            </span>
          </div>

          {peopleWhoOweMe.length === 0 ? (
            <p className="text-xs text-slate-400 py-2 italic">
              No one owes you right now.
            </p>
          ) : (
            <div className="space-y-2">
              {peopleWhoOweMe.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-green-50/50 border border-green-100/60"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="w-7 h-7 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-xs">
                      {getInitials(item.from_user_name)}
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      {item.from_user_name}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-green-600">
                    +{formatCurrency(item.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: You owe */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs uppercase font-bold tracking-wider text-red-700">
              You owe
            </span>
            <span className="text-xs font-semibold text-red-600">
              {formatCurrency(summary?.you_owe)}
            </span>
          </div>

          {peopleIOwe.length === 0 ? (
            <p className="text-xs text-slate-400 py-2 italic">
              You don't owe anyone right now.
            </p>
          ) : (
            <div className="space-y-2">
              {peopleIOwe.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-red-50/50 border border-red-100/60"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="w-7 h-7 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold text-xs">
                      {getInitials(item.to_user_name)}
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      {item.to_user_name}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-red-600">
                      -{formatCurrency(item.amount)}
                    </span>
                    <button
                      onClick={() => onSettleUp(item)}
                      className="px-2 py-1 text-[11px] font-semibold bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded shadow-2xs transition-colors cursor-pointer"
                    >
                      Settle
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BalanceSummary;
