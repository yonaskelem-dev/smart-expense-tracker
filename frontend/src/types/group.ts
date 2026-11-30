export interface Group {
  id: number;
  name: string;
  description: string | null;
  created_by: number;
  created_at: string;
  member_count?: number;
  expense_count?: number;
}

export interface GroupCreate {
  name: string;
  description?: string | null;
}

export interface GroupMember {
  id: number;
  group_id: number;
  user_id: number;
  joined_at: string;
}
