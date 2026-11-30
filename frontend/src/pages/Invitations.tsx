import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import invitationService from "../services/invitationService";
import type { Invitation } from "../types/invitation";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { formatDate } from "../utils/formatDate";

export const Invitations: React.FC = () => {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await invitationService.getMyInvitations();
      setInvitations(data);
    } catch {
      setError("Failed to load your invitations. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleAccept = async (invitation: Invitation) => {
    try {
      setProcessingId(invitation.id);
      setError(null);
      const res = await invitationService.acceptInvitation(invitation.id);
      setSuccessMessage(res.message);
      setInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        setError(axiosErr.response?.data?.detail || "Failed to accept invitation.");
      } else {
        setError("Error connecting to server.");
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleDecline = async (invitation: Invitation) => {
    try {
      setProcessingId(invitation.id);
      setError(null);
      const res = await invitationService.declineInvitation(invitation.id);
      setSuccessMessage(res.message);
      setInvitations((prev) => prev.filter((i) => i.id !== invitation.id));
    } catch (err: unknown) {
      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { data?: { detail?: string } } };
        setError(axiosErr.response?.data?.detail || "Failed to decline invitation.");
      } else {
        setError("Error connecting to server.");
      }
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return <Loading message="Loading your invitations..." />;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Group Invitations
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review and respond to invitations you have received to join expense-sharing groups.
        </p>
      </div>

      {successMessage && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-green-700 text-sm flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-green-600 hover:text-green-800 text-xs font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={fetchInvitations} />}

      {invitations.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-slate-800">No pending invitations</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            You don't have any pending group invitations right now. When a group member invites you, it will appear here.
          </p>
          <div className="mt-6">
            <Link
              to="/groups"
              className="inline-flex items-center px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 shadow-xs"
            >
              Go to My Groups
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {invitations.map((inv) => {
            const isProcessing = processingId === inv.id;

            return (
              <div
                key={inv.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></span>
                    <h3 className="text-base font-bold text-slate-900">
                      {inv.group_name}
                    </h3>
                  </div>

                  {inv.group_description && (
                    <p className="text-sm text-slate-600">
                      {inv.group_description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500 pt-1">
                    <span>
                      Invited by: <strong className="text-slate-700 font-semibold">{inv.inviter_name}</strong>
                    </span>
                    <span>•</span>
                    <span>Date: {formatDate(inv.created_at)}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2.5 shrink-0 pt-2 sm:pt-0">
                  <button
                    onClick={() => handleDecline(inv)}
                    disabled={isProcessing}
                    className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isProcessing ? "Processing..." : "Decline"}
                  </button>
                  <button
                    onClick={() => handleAccept(inv)}
                    disabled={isProcessing}
                    className="px-4 py-2 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg shadow-xs transition-colors disabled:opacity-50 flex items-center space-x-1.5 cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{isProcessing ? "Joining..." : "Accept"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Invitations;
