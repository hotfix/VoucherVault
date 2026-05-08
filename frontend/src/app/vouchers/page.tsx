'use client';

import { useState, useMemo } from 'react';
import { useVouchers } from '@/hooks/use-vouchers';
import { AppShell } from '@/components/layout/app-shell';
import { VoucherCard } from '@/components/vouchers/voucher-card';
import { formatCurrency, daysUntil } from '@/lib/utils';
import { Search } from 'lucide-react';

const FILTERS = [
  { key: 'all', label: 'Alle' },
  { key: 'ACTIVE', label: 'Aktiv' },
  { key: 'soon', label: 'Bald ablaufend' },
  { key: 'REDEEMED', label: 'Eingelöst' },
  { key: 'EXPIRED', label: 'Abgelaufen' },
];

export default function VouchersPage() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const { data: vouchers = [], isLoading } = useVouchers();

  const filtered = useMemo(() => {
    let list = vouchers;
    if (filter === 'soon') {
      list = list.filter((v) => {
        const d = daysUntil(v.expiryDate);
        return v.status === 'ACTIVE' && d !== null && d >= 0 && d <= 30;
      });
    } else if (filter !== 'all') {
      list = list.filter((v) => v.status === filter);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (v) =>
          v.code.toLowerCase().includes(q) ||
          v.provider?.name.toLowerCase().includes(q),
      );
    }
    return list;
  }, [vouchers, filter, search]);

  const stats = useMemo(() => {
    const active = vouchers.filter((v) => v.status === 'ACTIVE');
    const soon = active.filter((v) => {
      const d = daysUntil(v.expiryDate);
      return d !== null && d >= 0 && d <= 30;
    });
    const totalValue = active.reduce((sum, v) => sum + parseFloat(v.remainingValue), 0);
    const redeemed = vouchers.filter((v) => v.status === 'REDEEMED').length;

    return {
      activeCount: active.length,
      soonCount: soon.length,
      totalValue,
      redeemed,
    };
  }, [vouchers]);

  return (
    <AppShell>
      <div className="px-8 py-10 max-w-6xl mx-auto">
        <header className="mb-12 animate-fade-up">
          <p className="text-xs uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-subtle)' }}>
            §01 — übersicht
          </p>
          <h1 className="text-4xl tracking-tight mb-2">
            Deine <span className="serif">Sammlung</span>.
          </h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {stats.activeCount} aktive Gutscheine im Wert von {formatCurrency(stats.totalValue)}.
          </p>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-4 gap-px mb-10 animate-fade-up" style={{ background: 'var(--border)' }}>
          <Stat label="Aktive Gutscheine" value={String(stats.activeCount)} sub={`${stats.soonCount} bald ablaufend`} />
          <Stat label="Gesamtwert" value={formatCurrency(stats.totalValue)} sub="Verbleibend" />
          <Stat label="Eingelöst" value={String(stats.redeemed)} sub="Insgesamt" />
          <Stat label="Wertverlust vermieden" value={formatCurrency(stats.totalValue * 0.4)} sub="Geschätzt" />
        </section>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 animate-fade-up">
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className="px-3 py-1.5 text-xs rounded-full transition-all"
                style={{
                  background: filter === f.key ? 'var(--text)' : 'transparent',
                  color: filter === f.key ? 'var(--bg)' : 'var(--text-muted)',
                  border: filter === f.key ? '1px solid var(--text)' : '1px solid var(--border)',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search size={14} strokeWidth={1.6} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-subtle)' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Suchen..."
              className="pl-9 pr-3 py-2 text-sm bg-transparent outline-none transition-colors"
              style={{ border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text)' }}
            />
          </div>
        </div>

        {isLoading ? (
          <Skeletons />
        ) : filtered.length === 0 ? (
          <Empty hasVouchers={vouchers.length > 0} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((v) => (
              <VoucherCard key={v.id} voucher={v} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="p-5" style={{ background: 'var(--bg)' }}>
      <p className="text-[10px] uppercase tracking-[0.18em] mb-3" style={{ color: 'var(--text-subtle)' }}>
        {label}
      </p>
      <p className="text-2xl tracking-tight mb-1 font-medium">{value}</p>
      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        {sub}
      </p>
    </div>
  );
}

function Skeletons() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-36 skeleton rounded-lg" />
      ))}
    </div>
  );
}

function Empty({ hasVouchers }: { hasVouchers: boolean }) {
  return (
    <div className="text-center py-20">
      <p className="serif text-2xl mb-3">Nichts zu sehen.</p>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        {hasVouchers ? 'Keine Gutscheine im aktuellen Filter.' : 'Lege deinen ersten Gutschein an, um loszulegen.'}
      </p>
    </div>
  );
}
