import api from "./api";
import type { User, UserCreate, UserLogin, AuthResponse } from "../types/user";

export const authService = {
  async register(data: UserCreate): Promise<User> {
    const response = await api.post<User>("/auth/register", data);
    return response.data;
  },

  async login(data: UserLogin): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", data);
    return response.data;
  },

  async getProfile(): Promise<User> {
    const response = await api.get<User>("/users/me");
    return response.data;
  },

  async updateProfile(data: { name?: string; current_password?: string; new_password?: string }): Promise<User> {
    const response = await api.put<User>("/users/me", data);
    return response.data;
  },
};

export default authService;
