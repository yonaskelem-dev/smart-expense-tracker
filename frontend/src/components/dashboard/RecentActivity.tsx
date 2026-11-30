import React from "react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";

export interface RecentActivityItem {
  id: number;
  type: "expense" | "settlement";
  title: string;
  groupName: string;
  amount: number | string;
  date: string;
  paidByName: string;
  isReceived?: boolean;
}

interface RecentActivityProps {
  activities: RecentActivityItem[];
}

export const RecentActivity: React.FC<RecentActivityProps> = ({ activities }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Latest shared expenses and payment events
          </p>
        </div>
        <Link
          to="/expenses"
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
        >
          View All Expenses
        </Link>
      </div>

      {activities.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-xs text-slate-400 italic">No recent activity recorded yet.</p>
        </div>
      ) : (
        <div className="mt-3 divide-y divide-slate-100">
          {activities.map((item) => {
            const isSettlement = item.type === "settlement";
            const isReceived = item.isReceived;

            return (
              <div
                key={`${item.type}-${item.id}`}
                className="py-3 flex items-center justify-between hover:bg-slate-50/60 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                      isSettlement
                        ? isReceived
                          ? "bg-green-100 text-green-700"
                          : "bg-blue-100 text-blue-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {isSettlement ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">
                      {item.title}
                    </h4>
                    <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
                      <span className="text-blue-600 font-medium">{item.groupName}</span>
                      <span>•</span>
                      <span>
                        {isSettlement
                          ? isReceived
                            ? `Received from ${item.paidByName}`
                            : `Sent to ${item.paidByName}`
                          : `Paid by ${item.paidByName}`}
                      </span>
                      <span>•</span>
                      <span>{formatDate(item.date)}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`text-sm font-bold block ${
                      isSettlement && isReceived
                        ? "text-green-600"
                        : isSettlement && !isReceived
                        ? "text-blue-600"
                        : "text-slate-900"
                    }`}
                  >
                    {isSettlement && isReceived ? "+" : ""}
                    {formatCurrency(item.amount)}
                  </span>
                  <span
                    className={`text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded-full ${
                      isSettlement
                        ? isReceived
                          ? "bg-green-100 text-green-700"
                          : "bg-blue-100 text-blue-700"
                        : "text-slate-400"
                    }`}
                  >
                    {isSettlement ? (isReceived ? "Received" : "Paid") : "Expense"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RecentActivity;
