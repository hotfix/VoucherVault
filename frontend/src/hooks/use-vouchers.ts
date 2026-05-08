'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, Voucher } from '@/lib/api';

export function useVouchers(status?: string) {
  return useQuery({
    queryKey: ['vouchers', status],
    queryFn: async () => {
      const { data } = await api.get<Voucher[]>('/vouchers', {
        params: status ? { status } : {},
      });
      return data;
    },
  });
}

export function useVoucher(id: string) {
  return useQuery({
    queryKey: ['voucher', id],
    queryFn: async () => {
      const { data } = await api.get<Voucher>(`/vouchers/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post('/vouchers', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vouchers'] }),
  });
}

export function useUpdateVoucher(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.patch(`/vouchers/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vouchers'] });
      qc.invalidateQueries({ queryKey: ['voucher', id] });
    },
  });
}

export function useDeleteVoucher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/vouchers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['vouchers'] }),
  });
}

export function useRedeemVoucher(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (amount?: number) => {
      const { data } = await api.post(`/vouchers/${id}/redeem`, { amount });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vouchers'] });
      qc.invalidateQueries({ queryKey: ['voucher', id] });
    },
  });
}
