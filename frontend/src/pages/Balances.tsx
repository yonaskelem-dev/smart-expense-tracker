import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import balanceService from "../services/balanceService";
import settlementService from "../services/settlementService";
import groupService from "../services/groupService";
import type { BalanceSummaryResponse, MemberBalance, SettlementSuggestion } from "../types/balance";
import type { Group } from "../types/group";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { formatCurrency } from "../utils/formatCurrency";
import { useAuth } from "../context/AuthContext";

interface GroupBalanceDetail {
  group: Group;
  balances: MemberBalance[];
  suggestions: SettlementSuggestion[];
}

export const Balances: React.FC = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<BalanceSummaryResponse | null>(null);
  const [groupDetails, setGroupDetails] = useState<GroupBalanceDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Settlement Recording Modal State
  const [activeSettlement, setActiveSettlement] = useState<{
    groupId: number;
    suggestion: SettlementSuggestion;
  } | null>(null);
  const [repaymentAmount, setRepaymentAmount] = useState<string>("");
  const [submittingSettlement, setSubmittingSettlement] = useState(false);
  const [settlementError, setSettlementError] = useState<string | null>(null);
  const [settlementSuccess, setSettlementSuccess] = useState<string | null>(null);

  const fetchBalanceData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [summaryRes, groups] = await Promise.all([
        balanceService.getBalanceSummary(),
        groupService.getGroups(),
      ]);

      setSummary(summaryRes);

      const details = await Promise.all(
        groups.map(async (grp) => {
          try {
            const [balRes, sugRes] = await Promise.all([
              balanceService.getGroupBalances(grp.id),
              settlementService.getSettlementSuggestions(grp.id),
            ]);
            return {
              group: grp,
              balances: balRes.balances,
              suggestions: sugRes,
            };
          } catch {
            return {
              group: grp,
              balances: [],
              suggestions: [],
            };
          }
        })
      );

      setGroupDetails(details);
    } catch {
      setError("Failed to load balances and settlements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBalanceData();
  }, []);

  const handleRecordRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSettlement) return;

    setSettlementError(null);
    setSettlementSuccess(null);

    const amountNum = parseFloat(repaymentAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setSettlementError("Please enter a valid amount greater than zero.");
      return;
    }

    try {
      setSubmittingSettlement(true);
      await settlementService.recordSettlement({
        group_id: activeSettlement.groupId,
        paid_to: activeSettlement.suggestion.to_user_id,
        amount: repaymentAmount,
      });

      setSettlementSuccess(
        `Repayment of ${formatCurrency(amountNum)} to ${
          activeSettlement.suggestion.to_user_name
        } recorded successfully!`
      );
      setActiveSettlement(null);
      setRepaymentAmount("");
      await fetchBalanceData();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        setSettlementError(
          axiosErr.response?.data?.detail || "Failed to record repayment."
        );
      } else {
        setSettlementError("Connection error while recording repayment.");
      }
    } finally {
      setSubmittingSettlement(false);
    }
  };

  if (loading) {
    return <Loading message="Calculating balances and suggestions..." />;
  }

  const youAreOwed = parseFloat(String(summary?.you_are_owed || 0));
  const youOwe = parseFloat(String(summary?.you_owe || 0));
  const netBalance = parseFloat(String(summary?.net_balance || 0));

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Balances & Settlements
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review who owes whom and record settlements to clear debts
        </p>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchBalanceData} />}
      {settlementSuccess && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex justify-between items-center">
          <span>{settlementSuccess}</span>
          <button
            onClick={() => setSettlementSuccess(null)}
            className="text-green-600 hover:text-green-800 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
            You are owed
          </div>
          <div className="mt-2 text-2xl font-bold text-green-600">
            {formatCurrency(youAreOwed)}
          </div>
          <p className="mt-1 text-xs text-slate-400">Total owed to you across all groups</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
            You owe
          </div>
          <div className="mt-2 text-2xl font-bold text-red-600">
            {formatCurrency(youOwe)}
          </div>
          <p className="mt-1 text-xs text-slate-400">Total you owe other members</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
            {netBalance > 0
              ? "Overall To Receive"
              : netBalance < 0
              ? "Overall To Pay"
              : "Overall Status"}
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              netBalance > 0
                ? "text-green-600"
                : netBalance < 0
                ? "text-red-600"
                : "text-slate-700"
            }`}
          >
            {netBalance > 0
              ? `+${formatCurrency(netBalance)}`
              : netBalance < 0
              ? formatCurrency(Math.abs(netBalance))
              : "All Settled"}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {netBalance > 0
              ? "You should receive overall across all groups"
              : netBalance < 0
              ? "Total you need to pay overall across all groups"
              : "All accounts are completely balanced"}
          </p>
        </div>
      </div>

      {/* Group Balances & Settlement Suggestions Section */}
      <div className="space-y-6">
        <h2 className="text-lg font-bold text-slate-900">
          Group Balances & Suggested Settlements
        </h2>

        {groupDetails.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
            <p className="text-sm text-slate-500 font-medium">No active groups found</p>
            <p className="text-xs text-slate-400 mt-1">
              Join or create a group to start tracking balances.
            </p>
          </div>
        ) : (
          groupDetails.map(({ group, balances, suggestions }) => {
            const userBal = balances.find((b) => b.user_id === user?.id);
            const userNet = userBal ? parseFloat(String(userBal.net_balance)) : 0;

            return (
              <div
                key={group.id}
                className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
              >
                {/* Group Banner */}
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/50">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                      {group.name[0].toUpperCase()}
                    </div>
                    <div>
                      <Link
                        to={`/groups/${group.id}`}
                        className="text-base font-bold text-slate-900 hover:text-blue-600"
                      >
                        {group.name}
                      </Link>
                      <span className="text-xs text-slate-400 block">
                        {balances.length} members
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 uppercase font-semibold block">
                      {userNet > 0 ? "You get back" : userNet < 0 ? "You owe" : "Status"}
                    </span>
                    <span
                      className={`text-base font-bold ${
                        userNet > 0
                          ? "text-green-600"
                          : userNet < 0
                          ? "text-red-600"
                          : "text-slate-600"
                      }`}
                    >
                      {userNet > 0
                        ? `+${formatCurrency(userNet)}`
                        : userNet < 0
                        ? formatCurrency(Math.abs(userNet))
                        : "All Settled"}
                    </span>
                  </div>
                </div>

                <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left: Member Balances */}
                  <div>
                    <h3 className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-3">
                      Member Balances
                    </h3>
                    <div className="divide-y divide-slate-100">
                      {balances.map((m) => {
                        const bal = parseFloat(String(m.net_balance));
                        const isMe = m.user_id === user?.id;

                        return (
                          <div
                            key={m.user_id}
                            className="py-2.5 flex items-center justify-between text-sm"
                          >
                            <span className="font-medium text-slate-800">
                              {m.name} {isMe && "(You)"}
                            </span>
                            <span
                              className={`font-semibold ${
                                bal > 0
                                  ? "text-green-600"
                                  : bal < 0
                                  ? "text-red-600"
                                  : "text-slate-500"
                              }`}
                            >
                              {bal > 0 ? `+${formatCurrency(bal)}` : formatCurrency(bal)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Suggested Settlements */}
                  <div>
                    <h3 className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-3">
                      Suggested Settlements
                    </h3>
                    {suggestions.length === 0 ? (
                      <div className="text-xs text-slate-400 py-6 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
                        No outstanding debts in this group.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {suggestions.map((sug, idx) => {
                          const isPayer = sug.from_user_id === user?.id;
                          const isReceiver = sug.to_user_id === user?.id;

                          return (
                            <div
                              key={idx}
                              className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-medium text-slate-800">
                                  {isPayer ? "You" : sug.from_user_name}{" "}
                                  <span className="text-slate-400">owe</span>{" "}
                                  {isReceiver ? "You" : sug.to_user_name}
                                </span>
                                <div className="text-sm font-bold text-blue-600 mt-0.5">
                                  {formatCurrency(sug.amount)}
                                </div>
                              </div>

                              {isPayer && (
                                <button
                                  onClick={() => {
                                    setSettlementError(null);
                                    setActiveSettlement({
                                      groupId: group.id,
                                      suggestion: sug,
                                    });
                                    setRepaymentAmount(String(sug.amount));
                                  }}
                                  className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold text-xs transition-colors cursor-pointer"
                                >
                                  Settle Up
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Settle Up Modal */}
      {activeSettlement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 max-w-sm w-full p-6">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Record Repayment
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Recording this settlement logs your real repayment to{" "}
              <strong className="text-slate-800">
                {activeSettlement.suggestion.to_user_name}
              </strong>
              .
            </p>

            {settlementError && (
              <ErrorMessage message={settlementError} className="mb-3" />
            )}

            <form onSubmit={handleRecordRepayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Repayment Amount ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={repaymentAmount}
                  onChange={(e) => setRepaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSettlement(null)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSettlement}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {submittingSettlement ? "Recording..." : "Confirm Repayment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Balances;
