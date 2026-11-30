import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import groupService from "../services/groupService";
import expenseService from "../services/expenseService";
import balanceService from "../services/balanceService";
import settlementService from "../services/settlementService";
import invitationService from "../services/invitationService";
import type { Group } from "../types/group";
import type { Expense } from "../types/expense";
import type { BalanceSummaryResponse, SettlementSuggestion, MemberBalance, SettlementHistoryItem } from "../types/balance";
import type { Invitation } from "../types/invitation";
import BalanceSummary from "../components/dashboard/BalanceSummary";
import GroupCard from "../components/dashboard/GroupCard";
import RecentActivity, { type RecentActivityItem } from "../components/dashboard/RecentActivity";
import GroupForm from "../components/groups/GroupForm";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/formatCurrency";

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<BalanceSummaryResponse | null>(null);
  const [groups, setGroups] = useState<
    Array<
      Group & {
        memberCount: number;
        expenseCount: number;
        userBalance: number;
      }
    >
  >([]);
  const [allSuggestions, setAllSuggestions] = useState<SettlementSuggestion[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<Invitation[]>([]);
  const [paymentNotifications, setPaymentNotifications] = useState<SettlementHistoryItem[]>([]);
  const [dismissedPaymentIds, setDismissedPaymentIds] = useState<number[]>(() => {
    if (!user) return [];

    const storedIds = localStorage.getItem(`dismissed-payment-notifications:${user.id}`);
    if (!storedIds) return [];

    try {
      const parsedIds: unknown = JSON.parse(storedIds);
      return Array.isArray(parsedIds)
        ? parsedIds.filter((id): id is number => typeof id === "number" && Number.isInteger(id))
        : [];
    } catch {
      return [];
    }
  });
  const [activities, setActivities] = useState<RecentActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Group creation modal
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);

  // Settlement Recording Modal from dashboard "Settle Up"
  const [activeSettlementTarget, setActiveSettlementTarget] = useState<SettlementSuggestion | null>(null);
  const [settlementGroupId, setSettlementGroupId] = useState<number | null>(null);
  const [repaymentAmount, setRepaymentAmount] = useState<string>("");
  const [submittingRepayment, setSubmittingRepayment] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem(
        `dismissed-payment-notifications:${user.id}`,
        JSON.stringify(dismissedPaymentIds)
      );
    }
  }, [dismissedPaymentIds, user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // 1. Fetch balance summary, groups, pending invitations, and settlements
      const [summaryRes, groupList, invList, settlementsRes] = await Promise.all([
        balanceService.getBalanceSummary(),
        groupService.getGroups(),
        invitationService.getMyInvitations().catch(() => [] as Invitation[]),
        settlementService.getMySettlements().catch(() => [] as SettlementHistoryItem[]),
      ]);

      setSummary(summaryRes);
      setPendingInvitations(invList);

      // Filter recent payments where the current user received money
      const receivedPayments = settlementsRes.filter((s) => s.paid_to === user?.id);
      setPaymentNotifications(receivedPayments);

      // 2. Fetch details for each group
      const enrichedGroups: Array<
        Group & {
          memberCount: number;
          expenseCount: number;
          userBalance: number;
        }
      > = [];
      const collectedSuggestions: SettlementSuggestion[] = [];
      const recentExpenses: Array<{
        expense: Expense;
        groupName: string;
        members: MemberBalance[];
      }> = [];

      await Promise.all(
        groupList.map(async (grp) => {
          try {
            const [balRes, expRes, sugRes] = await Promise.all([
              balanceService.getGroupBalances(grp.id),
              expenseService.getGroupExpenses(grp.id),
              settlementService.getSettlementSuggestions(grp.id),
            ]);

            const userBal = balRes.balances.find((b) => b.user_id === user?.id);

            enrichedGroups.push({
              ...grp,
              memberCount: balRes.balances.length,
              expenseCount: expRes.length,
              userBalance: userBal ? parseFloat(String(userBal.net_balance)) : 0,
            });

            collectedSuggestions.push(...sugRes);

            expRes.forEach((exp) => {
              recentExpenses.push({
                expense: exp,
                groupName: grp.name,
                members: balRes.balances,
              });
            });
          } catch {
            enrichedGroups.push({
              ...grp,
              memberCount: 0,
              expenseCount: 0,
              userBalance: 0,
            });
          }
        })
      );

      setGroups(enrichedGroups);
      setAllSuggestions(collectedSuggestions);

      // 3. Format and merge both expenses and settlements into Recent Activity
      const formattedExpenses: RecentActivityItem[] = recentExpenses.map((item) => {
        const payer = item.members.find((m) => m.user_id === item.expense.paid_by);
        const payerName =
          item.expense.paid_by === user?.id
            ? "You"
            : payer
            ? payer.name
            : `User #${item.expense.paid_by}`;

        return {
          id: item.expense.id,
          type: "expense",
          title: item.expense.description,
          groupName: item.groupName,
          amount: item.expense.amount,
          date: item.expense.expense_date,
          paidByName: payerName,
        };
      });

      const formattedSettlements: RecentActivityItem[] = settlementsRes.map((s) => {
        const isReceived = s.paid_to === user?.id;
        return {
          id: s.id,
          type: "settlement",
          title: isReceived
            ? `Repayment from ${s.paid_by_name}`
            : `Repayment to ${s.paid_to_name}`,
          groupName: s.group_name,
          amount: s.amount,
          date: s.created_at,
          paidByName: isReceived ? s.paid_by_name : s.paid_to_name,
          isReceived: isReceived,
        };
      });

      const allActivities = [...formattedExpenses, ...formattedSettlements];
      allActivities.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );

      setActivities(allActivities.slice(0, 8));
    } catch {
      setError("Failed to load dashboard data. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [user?.id]);

  const handleSettleUpClick = (sug: SettlementSuggestion) => {
    setActiveSettlementTarget(sug);
    setRepaymentAmount(String(sug.amount));
  };

  const handleConfirmRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSettlementTarget) return;

    try {
      setSubmittingRepayment(true);
      let targetGroupId = settlementGroupId;
      if (!targetGroupId && groups.length > 0) {
        targetGroupId = groups[0].id;
      }

      if (targetGroupId) {
        await settlementService.recordSettlement({
          group_id: targetGroupId,
          paid_to: activeSettlementTarget.to_user_id,
          amount: repaymentAmount,
        });
      }

      setActiveSettlementTarget(null);
      setRepaymentAmount("");
      await fetchDashboardData();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        alert(axiosErr.response?.data?.detail || "Could not record repayment.");
      } else {
        alert("Failed to submit repayment.");
      }
    } finally {
      setSubmittingRepayment(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome back, {user?.name || "Friend"}
          </h1>
          <p className="text-sm text-slate-500">
            Here's a breakdown of your current balances, payments, and recent group activity
          </p>
        </div>
      </div>

      {/* Payment Received Notifications */}
      {paymentNotifications
        .filter((p) => !dismissedPaymentIds.includes(p.id))
        .slice(0, 2)
        .map((p) => (
          <div
            key={p.id}
            className="rounded-xl bg-green-50 border border-green-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-green-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-bold text-green-900">
                  Payment Received: +{formatCurrency(p.amount)} from {p.paid_by_name}!
                </h4>
                <p className="text-xs text-green-700">
                  {p.paid_by_name} sent you a repayment of {formatCurrency(p.amount)} in "{p.group_name}". Your balance has been updated.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDismissedPaymentIds((prev) => [...prev, p.id])}
              className="px-3 py-1.5 bg-white hover:bg-green-100 text-green-800 border border-green-300 rounded-lg text-xs font-semibold shadow-2xs transition-colors shrink-0 text-center cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        ))}

      {/* Pending Invitations Alert Banner */}
      {pendingInvitations.length > 0 && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-bold text-blue-900">
                You have {pendingInvitations.length} pending group {pendingInvitations.length === 1 ? "invitation" : "invitations"}!
              </h4>
              <p className="text-xs text-blue-700">
                You've been invited to join {pendingInvitations.map((i) => i.group_name).join(", ")}. Review and respond to start sharing expenses.
              </p>
            </div>
          </div>
          <Link
            to="/invitations"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors shrink-0 text-center"
          >
            View Invitations
          </Link>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={fetchDashboardData} />}

      {loading ? (
        <Loading message="Loading your dashboard..." />
      ) : (
        <>
          {/* Top Two-Column Grid: Left (Your Balances) ~35%, Right (Your Groups) ~65% */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5">
              <BalanceSummary
                summary={summary}
                suggestions={allSuggestions}
                currentUserId={user?.id}
                onSettleUp={handleSettleUpClick}
              />
            </div>
            <div className="lg:col-span-7">
              <GroupCard
                groups={groups}
                onCreateGroup={() => setShowCreateGroupModal(true)}
              />
            </div>
          </div>

          {/* Full-Width Recent Activity Card */}
          <div>
            <RecentActivity activities={activities} />
          </div>
        </>
      )}

      {/* Create Group Modal */}
      {showCreateGroupModal && (
        <GroupForm
          onSuccess={() => {
            setShowCreateGroupModal(false);
            fetchDashboardData();
          }}
          onCancel={() => setShowCreateGroupModal(false)}
        />
      )}

      {/* Settle Up Repayment Modal */}
      {activeSettlementTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 max-w-sm w-full p-6">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Record Repayment
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Record a repayment of{" "}
              <strong className="text-slate-800">
                ${activeSettlementTarget.amount}
              </strong>{" "}
              to{" "}
              <strong className="text-slate-800">
                {activeSettlementTarget.to_user_name}
              </strong>
              .
            </p>

            <form onSubmit={handleConfirmRepayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Group
                </label>
                <select
                  value={settlementGroupId || (groups[0]?.id || "")}
                  onChange={(e) => setSettlementGroupId(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {groups.map((grp) => (
                    <option key={grp.id} value={grp.id}>
                      {grp.name}
                    </option>
                  ))}
                </select>
              </div>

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
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSettlementTarget(null)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRepayment}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {submittingRepayment ? "Recording..." : "Confirm Repayment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
