import api from "./api";
import type { Invitation, AcceptInvitationResponse, DeclineInvitationResponse } from "../types/invitation";

const invitationService = {
  /**
   * Send an invitation to join a group by email address.
   * POST /groups/{groupId}/invitations
   */
  async sendInvitation(groupId: number, email: string): Promise<Invitation> {
    const response = await api.post<Invitation>(`/groups/${groupId}/invitations`, {
      email,
    });
    return response.data;
  },

  /**
   * Get all pending invitations received by the current user.
   * GET /invitations/
   */
  async getMyInvitations(): Promise<Invitation[]> {
    const response = await api.get<Invitation[]>("/invitations/");
    return response.data;
  },

  /**
   * Accept a pending invitation.
   * POST /invitations/{invitationId}/accept
   */
  async acceptInvitation(invitationId: number): Promise<AcceptInvitationResponse> {
    const response = await api.post<AcceptInvitationResponse>(
      `/invitations/${invitationId}/accept`
    );
    return response.data;
  },

  /**
   * Decline a pending invitation.
   * POST /invitations/{invitationId}/decline
   */
  async declineInvitation(invitationId: number): Promise<DeclineInvitationResponse> {
    const response = await api.post<DeclineInvitationResponse>(
      `/invitations/${invitationId}/decline`
    );
    return response.data;
  },

  /**
   * Get pending invitations sent for a specific group.
   * GET /groups/{groupId}/invitations
   */
  async getGroupInvitations(groupId: number): Promise<Invitation[]> {
    const response = await api.get<Invitation[]>(`/groups/${groupId}/invitations`);
    return response.data;
  },

  /**
   * Cancel a pending invitation.
   * DELETE /groups/{groupId}/invitations/{invitationId}
   */
  async cancelInvitation(
    groupId: number,
    invitationId: number
  ): Promise<{ message: string }> {
    const response = await api.delete<{ message: string }>(
      `/groups/${groupId}/invitations/${invitationId}`
    );
    return response.data;
  },
};

export default invitationService;
