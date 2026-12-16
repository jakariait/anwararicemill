import { create } from 'zustand';
import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL;

const TrustStore = create((set) => ({
  TrustStoreList: [],
  TrustStoreListLoading: false,
  TrustStoreListError: null,

  TrustStoreListRequest: async () => {
    set({ TrustStoreListLoading: true, TrustStoreListError: null });

    try {
      const res = await axios.get(`${apiUrl}/trusts`);

      if (res.data && res.data.success && Array.isArray(res.data.data)) {
        set({
          TrustStoreList: res.data.data,
          TrustStoreListLoading: false,
        });
      } else {
        throw new Error('Invalid data format: Expected an array');
      }
    } catch (error) {
      set({
        TrustStoreListError: error.message || 'Unknown Error',
        TrustStoreListLoading: false,
      });
    }
  },
}));

export default TrustStore;
