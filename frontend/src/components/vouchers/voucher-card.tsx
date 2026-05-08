'use client';

import Link from 'next/link';
import { Voucher } from '@/lib/api';
import { formatCurrency, getUrgency, urgencyColor, daysUntil } from '@/lib/utils';
import { ArrowUpRight, Clock } from 'lucide-react';

export function VoucherCard({ voucher }: { voucher: Voucher }) {
  const urgency = getUrgency(voucher.expiryDate);
  const colors = urgencyColor(urgency);
  const days = daysUntil(voucher.expiryDate);
  const isRedeemed = voucher.status === 'REDEEMED';
  const isExpired = voucher.status === 'EXPIRED' || urgency === 'expired';

  const remaining = parseFloat(voucher.remainingValue);
  const original = parseFloat(voucher.originalValue);
  const partiallyUsed = remaining < original && remaining > 0;
  const usedPct = ((original - remaining) / original) * 100;

  return (
    <Link
      href={`/vouchers/${voucher.id}`}
      className="group block animate-fade-up"
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        opacity: isRedeemed || isExpired ? 0.6 : 1,
      }}
    >
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-md flex items-center justify-center text-sm font-medium flex-shrink-0"
              style={{
                background: voucher.provider?.category?.color
                  ? `${voucher.provider.category.color}15`
                  : 'var(--bg-subtle)',
                color: voucher.provider?.category?.color ?? 'var(--text-muted)',
              }}
            >
              {(voucher.provider?.name ?? '?')[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{voucher.provider?.name ?? 'Unbekannter Anbieter'}</p>
              <p className="mono text-[11px] truncate" style={{ color: 'var(--text-subtle)' }}>
                {voucher.code}
              </p>
            </div>
          </div>
          <ArrowUpRight
            size={14}
            strokeWidth={1.5}
            className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1"
            style={{ color: 'var(--text-muted)' }}
          />
        </div>

        <div className="flex items-baseline justify-between mb-3">
          <div>
            <p className="text-2xl tracking-tight font-medium">
              {formatCurrency(voucher.remainingValue, voucher.currency)}
            </p>
            {partiallyUsed && (
              <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-subtle)' }}>
                von {formatCurrency(voucher.originalValue, voucher.currency)}
              </p>
            )}
          </div>
        </div>

        {partiallyUsed && (
          <div className="mb-3 h-0.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
            <div className="h-full" style={{ width: `${usedPct}%`, background: 'var(--accent)' }} />
          </div>
        )}

        <div className="flex items-center justify-between text-[11px]">
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded"
            style={{ background: colors.bg, color: colors.fg }}
          >
            {isRedeemed ? (
              'Eingelöst'
            ) : isExpired ? (
              'Abgelaufen'
            ) : days !== null ? (
              <>
                <Clock size={10} strokeWidth={1.8} />
                {days === 0 ? 'Heute' : days === 1 ? 'Morgen' : `${days} Tage`}
              </>
            ) : (
              'Kein Ablauf'
            )}
          </span>
          {voucher.provider?.category && (
            <span style={{ color: 'var(--text-subtle)' }}>
              {voucher.provider.category.name}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
