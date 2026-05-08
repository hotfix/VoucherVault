import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('vv_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('vv_token');
      localStorage.removeItem('vv_user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  },
);

export type Voucher = {
  id: string;
  code: string;
  pin?: string | null;
  originalValue: string;
  remainingValue: string;
  currency: string;
  expiryDate: string | null;
  status: 'ACTIVE' | 'REDEEMED' | 'EXPIRED' | 'ARCHIVED';
  notes?: string | null;
  imageUrl?: string | null;
  barcodeType?: string | null;
  createdAt: string;
  updatedAt: string;
  provider?: {
    id: string;
    name: string;
    type: string;
    logoUrl?: string;
    category?: { id: string; name: string; icon: string; color: string };
  } | null;
  reminders?: Array<{
    id: string;
    remindAt: string;
    channel: string;
    sent: boolean;
    sentAt?: string;
  }>;
  redemptionHistory?: Array<{
    id: string;
    amount: string;
    note?: string;
    redeemedAt: string;
  }>;
};

export type User = {
  id: string;
  email: string;
  name: string;
};
