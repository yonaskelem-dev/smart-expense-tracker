import React, { useState, useEffect } from "react";
import groupService from "../../services/groupService";
import invitationService from "../../services/invitationService";
import InviteMemberForm from "./InviteMemberForm";
import ErrorMessage from "../ErrorMessage";
import type { MemberBalance } from "../../types/balance";
import type { Invitation } from "../../types/invitation";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";
import { useAuth } from "../../context/AuthContext";

interface MemberListProps {
  groupId: number;
  members: MemberBalance[];
  onMembersChange: () => void;
}

export const MemberList: React.FC<MemberListProps> = ({
  groupId,
  members,
  onMembersChange,
}) => {
  const { user } = useAuth();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [pendingInvitations, setPendingInvitations] = useState<Invitation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchPendingInvitations = async () => {
    try {
      const data = await invitationService.getGroupInvitations(groupId);
      setPendingInvitations(data);
    } catch {
      // Non-critical if user doesn't have permissions or failure
    }
  };

  useEffect(() => {
    fetchPendingInvitations();
  }, [groupId]);

  const handleRemoveMember = async (memberId: number, memberName: string) => {
    if (memberId === user?.id) {
      alert("You cannot remove yourself from the group.");
      return;
    }

    if (!confirm(`Are you sure you want to remove ${memberName} from this group?`)) {
      return;
    }

    try {
      setError(null);
      await groupService.removeMember(groupId, memberId);
      setSuccess(`${memberName} removed from group.`);
      onMembersChange();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        setError(axiosErr.response?.data?.detail || "Could not remove user.");
      } else {
        setError("Error removing member.");
      }
    }
  };

  const handleCancelInvitation = async (invitationId: number, email: string) => {
    if (!confirm(`Cancel pending invitation sent to ${email}?`)) {
      return;
    }

    try {
      setError(null);
      await invitationService.cancelInvitation(groupId, invitationId);
      setSuccess(`Invitation to ${email} cancelled.`);
      fetchPendingInvitations();
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        setError(axiosErr.response?.data?.detail || "Could not cancel invitation.");
      } else {
        setError("Error cancelling invitation.");
      }
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5 space-y-4">
      {/* Header with Invite Button */}
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900">
          Group Members ({members.length})
        </h3>
        <button
          onClick={() => setShowInviteModal(true)}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center space-x-1 cursor-pointer"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>Invite Member</span>
        </button>
      </div>

      {error && <ErrorMessage message={error} />}
      {success && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-green-700 text-xs flex items-center justify-between">
          <span>{success}</span>
          <button
            onClick={() => setSuccess(null)}
            className="text-green-700 hover:text-green-900 font-bold ml-2 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Member roster */}
      <div className="divide-y divide-slate-100">
        {members.map((m) => {
          const net = parseFloat(String(m.net_balance || 0));
          const isCurrentUser = m.user_id === user?.id;

          return (
            <div
              key={m.user_id}
              className="py-3 flex items-center justify-between hover:bg-slate-50/50 px-1 rounded-md transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                  {m.name ? m.name[0].toUpperCase() : "U"}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-800 flex items-center space-x-1.5">
                    <span>{m.name}</span>
                    {isCurrentUser && (
                      <span className="text-[11px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium">
                        You
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <div
                    className={`text-sm font-bold ${
                      net > 0
                        ? "text-green-600"
                        : net < 0
                        ? "text-red-600"
                        : "text-slate-500"
                    }`}
                  >
                    {net > 0 ? `+${formatCurrency(net)}` : formatCurrency(net)}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {net > 0 ? "gets back" : net < 0 ? "owes" : "settled"}
                  </span>
                </div>

                {!isCurrentUser && (
                  <button
                    onClick={() => handleRemoveMember(m.user_id, m.name)}
                    title="Remove member"
                    className="text-slate-400 hover:text-red-600 p-1.5 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pending Invitations Section */}
      {pendingInvitations.length > 0 && (
        <div className="pt-3 border-t border-slate-100">
          <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
            Pending Invitations ({pendingInvitations.length})
          </h4>
          <div className="space-y-2">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-800">
                    {inv.invited_user_email}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Invited {formatDate(inv.created_at)}
                  </div>
                </div>
                <button
                  onClick={() => handleCancelInvitation(inv.id, inv.invited_user_email)}
                  title="Cancel invitation"
                  className="text-xs text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {showInviteModal && (
        <InviteMemberForm
          groupId={groupId}
          onSuccess={() => {
            setShowInviteModal(false);
            fetchPendingInvitations();
            onMembersChange();
          }}
          onCancel={() => setShowInviteModal(false)}
        />
      )}
    </div>
  );
};

export default MemberList;
