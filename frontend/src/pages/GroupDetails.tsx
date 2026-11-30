import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import groupService from "../services/groupService";
import expenseService from "../services/expenseService";
import balanceService from "../services/balanceService";
import settlementService from "../services/settlementService";
import type { Group } from "../types/group";
import type { Expense } from "../types/expense";
import type { MemberBalance, SettlementSuggestion } from "../types/balance";
import MemberList from "../components/groups/MemberList";
import ExpenseForm from "../components/expenses/ExpenseForm";
import ExpenseList from "../components/expenses/ExpenseList";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDate } from "../utils/formatDate";
import { useAuth } from "../context/AuthContext";


export const GroupDetails: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const numericGroupId = parseInt(groupId || "0", 10);
  const { user } = useAuth();

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<MemberBalance[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [suggestions, setSuggestions] = useState<SettlementSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddExpense, setShowAddExpense] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [repaymentTarget, setRepaymentTarget] = useState<SettlementSuggestion | null>(null);
  const [repaymentAmount, setRepaymentAmount] = useState<string>("");
  const [repaying, setRepaying] = useState(false);
  // New state to hold the suggestion the user wants to settle


  const fetchGroupData = async () => {
    if (!numericGroupId) return;
    try {
      setLoading(true);
      setError(null);

      const [groupData, balancesData, expensesData, suggestionsData] =
        await Promise.all([
          groupService.getGroup(numericGroupId),
          balanceService.getGroupBalances(numericGroupId),
          expenseService.getGroupExpenses(numericGroupId),
          settlementService.getSettlementSuggestions(numericGroupId),
        ]);

      setGroup(groupData);
      setMembers(balancesData.balances);
      setExpenses(expensesData);
      setSuggestions(suggestionsData);
    } catch {
      setError("Failed to load group details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupData();
  }, [numericGroupId]);

  const handleRecordRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repaymentTarget || !repaymentAmount) return;

    try {
      setRepaying(true);
      await settlementService.recordSettlement({
        group_id: numericGroupId,
        paid_to: repaymentTarget.to_user_id,
        amount: repaymentAmount,
      });
      setRepaymentTarget(null);
      setRepaymentAmount("");
      await fetchGroupData();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        alert(axiosErr.response?.data?.detail || "Failed to record repayment.");
      } else {
        alert("Error connecting to server.");
      }
    } finally {
      setRepaying(false);
    }
  };

  if (loading) {
    return <Loading message="Loading group details..." />;
  }

  if (error || !group) {
    return (
      <div className="space-y-4">
        <ErrorMessage message={error || "Group not found."} onRetry={fetchGroupData} />
        <Link
          to="/groups"
          className="text-sm font-semibold text-blue-600 hover:underline inline-block"
        >
          ← Back to Groups
        </Link>
      </div>
    );
  }

  const userBalanceObj = members.find((m) => m.user_id === user?.id);
  const userNetBalance = userBalanceObj ? parseFloat(String(userBalanceObj.net_balance)) : 0;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Top Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
            <Link to="/groups" className="hover:text-blue-600 hover:underline">
              Groups
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">{group.name}</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center space-x-3">
            <span>{group.name}</span>
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-normal">
              Group #{group.id}
            </span>
          </h1>

          {group.description && (
            <p className="text-sm text-slate-500 mt-1">{group.description}</p>
          )}
          <p className="text-xs text-slate-400 mt-1">
            Created on {formatDate(group.created_at)}
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
          <div className="text-right sm:mr-4">
            <span className="block text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
              {userNetBalance > 0
                ? "You get back"
                : userNetBalance < 0
                  ? "You owe"
                  : "Status"}
            </span>
            <span
              className={`text-lg font-bold ${userNetBalance > 0
                  ? "text-green-600"
                  : userNetBalance < 0
                    ? "text-red-600"
                    : "text-slate-600"
                }`}
            >
              {userNetBalance > 0
                ? `+${formatCurrency(userNetBalance)}`
                : userNetBalance < 0
                  ? formatCurrency(Math.abs(userNetBalance))
                  : "All Settled"}
            </span>
          </div>

          {/* Add Expense button */}
          <button
            onClick={() => {
              setEditingExpense(null);
              setShowAddExpense(true);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors flex items-center space-x-2 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left side Expenses, Right side Members & Settlements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column – Expenses */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Group Expenses ({expenses.length})
              </h2>
            </div>

            <ExpenseList
              expenses={expenses}
              members={members}
              onExpenseDeleted={fetchGroupData}
              onEditExpense={(exp) => {
                setEditingExpense(exp);
                setShowAddExpense(true);
              }}
            />
          </div>
        </div>

        {/* Right Column – Members & Settlement Suggestions */}
        <div className="space-y-6">
          <MemberList
            groupId={numericGroupId}
            members={members}
            onMembersChange={fetchGroupData}
          />

          <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              Settlement Suggestions
            </h3>

            {suggestions.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">
                All balances are fully settled!
              </p>
            ) : (
              <div className="space-y-2.5">
                {suggestions.map((sug, idx) => {
                  const isUserPaying = sug.from_user_id === user?.id;
                  const isUserReceiving = sug.to_user_id === user?.id;

                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-800">
                          {isUserPaying ? "You" : sug.from_user_name} <span className="text-slate-400 font-normal">pays</span> {isUserReceiving ? "You" : sug.to_user_name}
                        </div>
                        <div className="text-sm font-bold text-blue-600 mt-0.5">
                          {formatCurrency(sug.amount)}
                        </div>
                      </div>

                      {isUserPaying && (

                        <button
                          onClick={() => {
                            setRepaymentTarget(sug);
                            setRepaymentAmount(String(sug.amount));
                          }}
                          className="px-2.5 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-md font-semibold text-xs transition-colors cursor-pointer"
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

      {/* Expense Modal (Create / Edit) */}
      {showAddExpense && (
        <ExpenseForm
          groupId={numericGroupId}
          members={members}
          existingExpense={editingExpense}
          onSuccess={() => {
            setShowAddExpense(false);
            setEditingExpense(null);
            fetchGroupData();
          }}
          onCancel={() => {
            setShowAddExpense(false);
            setEditingExpense(null);
          }}
        />
      )}

      {/* Settlement Recording Modal */}
      {repaymentTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 max-w-sm w-full p-6">
            <h3 className="text-base font-bold text-slate-900 mb-2">Record Repayment</h3>
            <p className="text-xs text-slate-500 mb-4">
              Confirm recording a repayment to <strong className="text-slate-700">{repaymentTarget.to_user_name}</strong>.
            </p>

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
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRepaymentTarget(null)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={repaying}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {repaying ? "Recording..." : "Confirm Repayment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      );
    };
    
    export default GroupDetails;
