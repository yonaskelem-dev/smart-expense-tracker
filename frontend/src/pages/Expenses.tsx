import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import groupService from "../services/groupService";
import expenseService from "../services/expenseService";
import balanceService from "../services/balanceService";
import type { Group } from "../types/group";
import type { Expense } from "../types/expense";
import type { MemberBalance } from "../types/balance";
import ExpenseList from "../components/expenses/ExpenseList";
import ExpenseForm from "../components/expenses/ExpenseForm";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { formatCurrency } from "../utils/formatCurrency";

interface GroupExpenseData {
  group: Group;
  expenses: Expense[];
  members: MemberBalance[];
}

export const Expenses: React.FC = () => {
  const [data, setData] = useState<GroupExpenseData[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | "all">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [activeGroupForAdd, setActiveGroupForAdd] = useState<GroupExpenseData | null>(null);

  const fetchAllExpenses = async () => {
    try {
      setLoading(true);
      setError(null);
      const groups = await groupService.getGroups();

      const details = await Promise.all(
        groups.map(async (grp) => {
          try {
            const [expenses, balancesRes] = await Promise.all([
              expenseService.getGroupExpenses(grp.id),
              balanceService.getGroupBalances(grp.id),
            ]);
            return {
              group: grp,
              expenses,
              members: balancesRes.balances,
            };
          } catch {
            return {
              group: grp,
              expenses: [],
              members: [],
            };
          }
        })
      );

      setData(details);
    } catch {
      setError("Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllExpenses();
  }, []);

  // Filter groups according to selected group dropdown
  const filteredData =
    selectedGroupId === "all"
      ? data
      : data.filter((d) => d.group.id === selectedGroupId);

  const totalExpenseCount = filteredData.reduce(
    (sum, d) => sum + d.expenses.length,
    0
  );

  const totalExpenseSum = filteredData.reduce(
    (sum, d) =>
      sum +
      d.expenses.reduce(
        (expSum, e) => expSum + (parseFloat(String(e.amount)) || 0),
        0
      ),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Expenses
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track and manage shared bills across all your groups
          </p>
        </div>

        {data.length > 0 && (
          <button
            onClick={() => {
              const defaultGrp =
                selectedGroupId !== "all"
                  ? data.find((d) => d.group.id === selectedGroupId)
                  : data[0];
              if (defaultGrp) {
                setActiveGroupForAdd(defaultGrp);
                setEditingExpense(null);
                setShowAddModal(true);
              }
            }}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors flex items-center space-x-2 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Expense</span>
          </button>
        )}
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchAllExpenses} />}

      {/* Summary Banner & Group Selector */}
      {data.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center space-x-4">
            <div>
              <span className="text-xs text-slate-400 uppercase font-semibold">
                Total Expenses
              </span>
              <div className="text-xl font-bold text-slate-900">
                {totalExpenseCount}
              </div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <span className="text-xs text-slate-400 uppercase font-semibold">
                Combined Amount
              </span>
              <div className="text-xl font-bold text-blue-600">
                {formatCurrency(totalExpenseSum)}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <span className="text-xs font-medium text-slate-600">Filter Group:</span>
            <select
              value={selectedGroupId}
              onChange={(e) =>
                setSelectedGroupId(
                  e.target.value === "all" ? "all" : parseInt(e.target.value, 10)
                )
              }
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Groups ({data.length})</option>
              {data.map((d) => (
                <option key={d.group.id} value={d.group.id}>
                  {d.group.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <Loading message="Loading expenses..." />
      ) : data.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
          <h3 className="text-lg font-bold text-slate-800">No groups or expenses</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-6">
            You must belong to at least one group to start tracking expenses.
          </p>
          <Link
            to="/groups"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors inline-block"
          >
            Go to Groups
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredData.map((groupData) => (
            <div
              key={groupData.group.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                    {groupData.group.name[0].toUpperCase()}
                  </div>
                  <div>
                    <Link
                      to={`/groups/${groupData.group.id}`}
                      className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors"
                    >
                      {groupData.group.name}
                    </Link>
                    <span className="text-xs text-slate-400 block">
                      {groupData.members.length} members
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveGroupForAdd(groupData);
                    setEditingExpense(null);
                    setShowAddModal(true);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                >
                  + Add Expense
                </button>
              </div>

              <ExpenseList
                expenses={groupData.expenses}
                members={groupData.members}
                onExpenseDeleted={fetchAllExpenses}
                onEditExpense={(exp) => {
                  setActiveGroupForAdd(groupData);
                  setEditingExpense(exp);
                  setShowAddModal(true);
                }}
              />
            </div>
          ))}
        </div>
      )}

      {showAddModal && activeGroupForAdd && (
        <ExpenseForm
          groupId={activeGroupForAdd.group.id}
          members={activeGroupForAdd.members}
          existingExpense={editingExpense}
          onSuccess={() => {
            setShowAddModal(false);
            setEditingExpense(null);
            fetchAllExpenses();
          }}
          onCancel={() => {
            setShowAddModal(false);
            setEditingExpense(null);
          }}
        />
      )}
    </div>
  );
};

export default Expenses;
