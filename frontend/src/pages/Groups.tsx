import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import groupService from "../services/groupService";
import balanceService from "../services/balanceService";
import type { Group } from "../types/group";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import GroupForm from "../components/groups/GroupForm";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDate } from "../utils/formatDate";
import { useAuth } from "../context/AuthContext";

interface GroupWithBalance extends Group {
  memberCount: number;
  userBalance: number;
}

export const Groups: React.FC = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState<GroupWithBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      setError(null);
      const groupList = await groupService.getGroups();

      // For each group, fetch members and balance
      const enriched = await Promise.all(
        groupList.map(async (grp) => {
          try {
            const balRes = await balanceService.getGroupBalances(grp.id);
            const userBal = balRes.balances.find((b) => b.user_id === user?.id);
            return {
              ...grp,
              memberCount: balRes.balances.length,
              userBalance: userBal ? parseFloat(String(userBal.net_balance)) : 0,
            };
          } catch {
            return {
              ...grp,
              memberCount: 0,
              userBalance: 0,
            };
          }
        })
      );

      setGroups(enriched);
    } catch {
      setError("Failed to load your groups. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, [user?.id]);

  return (
    <div className="space-y-6">
      {/* Header with Title and Create Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Your Groups</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your shared expense circles and track balances
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Create Group</span>
        </button>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchGroups} />}

      {loading ? (
        <Loading message="Loading groups..." />
      ) : groups.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-slate-800">No groups yet</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1 mb-6">
            Create your first group to start splitting expenses with friends, roommates, or colleagues.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Create Your First Group
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {groups.map((group) => {
            const hasPositive = group.userBalance > 0;
            const hasNegative = group.userBalance < 0;

            return (
              <Link
                key={group.id}
                to={`/groups/${group.id}`}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-base">
                      {group.name[0].toUpperCase()}
                    </div>
                    <span className="text-xs text-slate-400">
                      Created {formatDate(group.created_at)}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-3 hover:text-blue-600 transition-colors">
                    {group.name}
                  </h3>
                  {group.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {group.description}
                    </p>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">
                    {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
                  </span>
                  <div className="text-right">
                    <span className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                      Your balance
                    </span>
                    <span
                      className={`font-bold text-sm ${
                        hasPositive
                          ? "text-green-600"
                          : hasNegative
                          ? "text-red-600"
                          : "text-slate-600"
                      }`}
                    >
                      {hasPositive
                        ? `+${formatCurrency(group.userBalance)}`
                        : formatCurrency(group.userBalance)}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <GroupForm
          onSuccess={() => {
            setShowCreateModal(false);
            fetchGroups();
          }}
          onCancel={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};

export default Groups;
