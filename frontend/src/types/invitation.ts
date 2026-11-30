export interface Invitation {
  id: number;
  group_id: number;
  group_name: string;
  group_description: string | null;
  inviter_user_id: number;
  inviter_name: string;
  invited_user_id: number;
  invited_user_name: string;
  invited_user_email: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
  responded_at: string | null;
}

export interface InvitationCreate {
  email: string;
}

export interface AcceptInvitationResponse {
  message: string;
  group_id: number;
}

export interface DeclineInvitationResponse {
  message: string;
}
