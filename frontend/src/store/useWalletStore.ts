import { create } from 'zustand';
import api from '../api/client';

interface Wallet {
  address: string;
  balance: string;
}

interface WalletState {
  wallet: Wallet | null;
  isLoading: boolean;
  fetchWallet: () => Promise<void>;
  refreshBalance: () => Promise<void>;
}

export const useWalletStore = create<WalletState>((set, get) => ({
  wallet: null,
  isLoading: false,

  fetchWallet: async () => {
    try {
      set({ isLoading: true });
      const response = await api.get('/wallet');
      set({ wallet: response.data.wallet, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch wallet:', error);
      set({ isLoading: false });
    }
  },

  refreshBalance: async () => {
    await get().fetchWallet();
  },
}));
