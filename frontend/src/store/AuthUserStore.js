import { create } from 'zustand';
import axios from 'axios';
import useWishlistStore from './useWishlistStore';

const apiUrl = import.meta.env.VITE_API_URL;

const useAuthUserStore = create((set) => ({
  user: null,
  token: localStorage.getItem('user_token') || null,
  error: null,
  loading: false,

  // Login
  login: async (emailOrPhone, password) => {
    set({ loading: true, error: null });

    try {
      const res = await axios.post(`${apiUrl}/login`, {
        emailOrPhone,
        password,
      });

      const { user } = res.data;

      // Save token and user
      localStorage.setItem('user_token', user.token);
      set({ user, token: user.token, loading: false });

      // Fetch wishlist after successful login
      await useWishlistStore.getState().getWishlist();
    } catch (error) {
      console.error('Login error:', error.response || error);
      set({
        error: 'Login failed. Please check your credentials.',
        loading: false,
      });
    }
  },

  // Initialize
  initialize: async () => {
    const token = localStorage.getItem('user_token');
    if (!token) return set({ loading: false });

    set({ loading: true });

    try {
      const res = await axios.get(`${apiUrl}/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      set({ user: res.data.user, token, loading: false });

      // Fetch wishlist on initialization
      await useWishlistStore.getState().getWishlist();
    } catch (error) {
      console.error('Initialization error:', error.response || error);
      localStorage.removeItem('user_token');
      set({ user: null, token: null, loading: false });
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem('user_token');
    set({ user: null, token: null });

    // Clear wishlist locally on logout (no need to call API since token is removed)
    useWishlistStore.getState().setWishlist([]);
  },
}));

export default useAuthUserStore;
