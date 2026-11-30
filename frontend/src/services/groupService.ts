import api from "./api";
import type { Group, GroupCreate, GroupMember } from "../types/group";

export const groupService = {
  async getGroups(): Promise<Group[]> {
    const response = await api.get<Group[]>("/groups/");
    return response.data;
  },

  async getGroup(groupId: number): Promise<Group> {
    const response = await api.get<Group>(`/groups/${groupId}`);
    return response.data;
  },

  async createGroup(data: GroupCreate): Promise<Group> {
    const response = await api.post<Group>("/groups/", data);
    return response.data;
  },

  async removeMember(groupId: number, userId: number): Promise<GroupMember> {
    const response = await api.delete<GroupMember>(
      `/groups/${groupId}/members/${userId}`
    );
    return response.data;
  },
};

export default groupService;
