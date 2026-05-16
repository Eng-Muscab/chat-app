import { create } from 'zustand';
import api from '../utils/api';
import { connectSocket, disconnectSocket } from '../utils/socket';

export const useAuthStore = create((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  isLoading: false,
  isAuthenticated: false,
  friends: [],

  init: async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      set({ isLoading: true });
      const { data } = await api.get('/auth/me');
      set({ user: data.user, isAuthenticated: true });
      connectSocket(token);
      try {
        const friendsRes = await api.get('/users/friends');
        set({ friends: friendsRes.data.friends || [] });
      } catch {
        set({ friends: [] });
      }
    } catch {
      localStorage.removeItem('token');
      set({ token: null });
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    localStorage.setItem('token', data.token);
    set({ user: data.user, token: data.token, isAuthenticated: true });
    connectSocket(data.token);
    try {
      const friendsRes = await api.get('/users/friends');
      set({ friends: friendsRes.data.friends || [] });
    } catch {
      set({ friends: [] });
    }
    return data;
  },

  login: async (formData) => {
    const { data } = await api.post('/auth/login', formData);
    localStorage.setItem('token', data.token);
    set({ user: data.user, token: data.token, isAuthenticated: true });
    connectSocket(data.token);
    try {
      const friendsRes = await api.get('/users/friends');
      set({ friends: friendsRes.data.friends || [] });
    } catch {
      set({ friends: [] });
    }
    return data;
  },

  logout: () => {
    localStorage.removeItem('token');
    disconnectSocket();
    set({ user: null, token: null, isAuthenticated: false, friends: [] });
  },

  updateProfile: async (profileData) => {
    const { data } = await api.put('/auth/profile', profileData);
    set({ user: data.user });
  },

  searchUsers: async (query) => {
    const { data } = await api.get('/users/search', { params: { query } });
    return data.users || [];
  },

  addFriend: async (userId) => {
    const { data } = await api.post(`/users/${userId}/friends`);
    set({ friends: data.friends || [] });
    return data.friends || [];
  },
}));
