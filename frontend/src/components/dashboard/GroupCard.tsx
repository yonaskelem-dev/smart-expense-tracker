import React from "react";
import { Link } from "react-router-dom";
import type { Group } from "../../types/group";
import { formatCurrency } from "../../utils/formatCurrency";

interface GroupCardProps {
  groups: Array<
    Group & {
      memberCount: number;
      expenseCount: number;
      userBalance: number;
    }
  >;
  onCreateGroup: () => void;
}

export const GroupCard: React.FC<GroupCardProps> = ({
  groups,
  onCreateGroup,
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between h-full">
      <div>
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Your Groups</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Active sharing circles ({groups.length})
            </p>
          </div>
          <button
            onClick={onCreateGroup}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-2xs transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <span>+</span>
            <span>Create Group</span>
          </button>
        </div>

        {/* Groups List */}
        {groups.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-xs text-slate-500 font-medium">
              You haven't joined any groups yet.
            </p>
            <button
              onClick={onCreateGroup}
              className="mt-2 text-xs text-blue-600 font-semibold hover:underline"
            >
              Create your first group
            </button>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-slate-100">
            {groups.map((group) => {
              const hasPositive = group.userBalance > 0;
              const hasNegative = group.userBalance < 0;

              return (
                <Link
                  key={group.id}
                  to={`/groups/${group.id}`}
                  className="py-3 flex items-center justify-between hover:bg-slate-50/70 px-2 rounded-lg transition-colors group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      {group.name[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {group.name}
                      </h3>
                      <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
                        <span>
                          {group.memberCount}{" "}
                          {group.memberCount === 1 ? "member" : "members"}
                        </span>
                        <span>•</span>
                        <span>
                          {group.expenseCount}{" "}
                          {group.expenseCount === 1 ? "expense" : "expenses"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-sm font-bold block ${
                        hasPositive
                          ? "text-green-600"
                          : hasNegative
                          ? "text-red-600"
                          : "text-slate-500"
                      }`}
                    >
                      {hasPositive
                        ? `+${formatCurrency(group.userBalance)}`
                        : formatCurrency(group.userBalance)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {hasPositive
                        ? "you are owed"
                        : hasNegative
                        ? "you owe"
                        : "settled"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {groups.length > 0 && (
        <div className="pt-3 mt-2 border-t border-slate-100 text-right">
          <Link
            to="/groups"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
          >
            Manage all groups →
          </Link>
        </div>
      )}
    </div>
  );
};

export default GroupCard;
