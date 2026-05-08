'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useVoucher, useRedeemVoucher, useDeleteVoucher } from '@/hooks/use-vouchers';
import { AppShell } from '@/components/layout/app-shell';
import { formatCurrency, formatDate, daysUntil, getUrgency, urgencyColor } from '@/lib/utils';
import { ArrowLeft, Copy, Eye, EyeOff, Trash2, Check, Bell, ExternalLink } from 'lucide-react';

export default function VoucherDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: voucher, isLoading } = useVoucher(params.id);
  const redeem = useRedeemVoucher(params.id);
  const remove = useDeleteVoucher();

  const [showPin, setShowPin] = useState(false);
  const [redeemAmount, setRedeemAmount] = useState('');
  const [redeemMode, setRedeemMode] = useState(false);

  if (isLoading) {
    return (
      <AppShell>
        <div className="px-8 py-10 max-w-3xl mx-auto">
          <div className="h-6 w-24 skeleton rounded mb-8" />
          <div className="h-12 w-1/2 skeleton rounded mb-6" />
          <div className="h-64 skeleton rounded-lg" />
        </div>
      </AppShell>
    );
  }

  if (!voucher) {
    return (
      <AppShell>
        <div className="px-8 py-10 max-w-3xl mx-auto text-center">
          <p className="serif text-3xl mb-4">Nicht gefunden.</p>
          <Link href="/vouchers" className="text-sm underline" style={{ color: 'var(--text-muted)' }}>
            Zurück zur Übersicht
          </Link>
        </div>
      </AppShell>
    );
  }

  const urgency = getUrgency(voucher.expiryDate);
  const colors = urgencyColor(urgency);
  const days = daysUntil(voucher.expiryDate);
  const remaining = parseFloat(voucher.remainingValue);
  const original = parseFloat(voucher.originalValue);
  const usedPct = ((original - remaining) / original) * 100;
  const isClosed = voucher.status !== 'ACTIVE';

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} kopiert`);
  };

  const handleRedeem = async () => {
    const amount = redeemAmount ? parseFloat(redeemAmount) : undefined;
    if (amount && (amount <= 0 || amount > remaining)) {
      toast.error('Ungültiger Betrag');
      return;
    }
    try {
      await redeem.mutateAsync(amount);
      toast.success(amount ? `${formatCurrency(amount)} eingelöst` : 'Vollständig eingelöst');
      setRedeemMode(false);
      setRedeemAmount('');
    } catch {
      toast.error('Einlösen fehlgeschlagen');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Diesen Gutschein wirklich löschen?')) return;
    try {
      await remove.mutateAsync(voucher.id);
      toast.success('Gelöscht');
      router.push('/vouchers');
    } catch {
      toast.error('Löschen fehlgeschlagen');
    }
  };

  return (
    <AppShell>
      <div className="px-8 py-10 max-w-3xl mx-auto animate-fade-up">
        <Link
          href="/vouchers"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] mb-8 transition-colors hover:text-current"
          style={{ color: 'var(--text-subtle)' }}
        >
          <ArrowLeft size={12} strokeWidth={1.6} />
          Zurück
        </Link>

        <header className="mb-10">
          <div className="flex items-center gap-2 mb-3">
            <span
              className="text-[10px] uppercase tracking-[0.2em] px-2 py-1 rounded"
              style={{ background: colors.bg, color: colors.fg }}
            >
              {voucher.status === 'REDEEMED' ? 'Eingelöst' : voucher.status === 'EXPIRED' ? 'Abgelaufen' : colors.label}
            </span>
            {voucher.provider?.category && (
              <span className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                · {voucher.provider.category.name}
              </span>
            )}
          </div>
          <h1 className="text-4xl tracking-tight mb-2">
            {voucher.provider?.name ?? 'Unbekannter Anbieter'}
          </h1>
          {voucher.provider?.website && (
            <a
              href={voucher.provider.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs underline underline-offset-4"
              style={{ color: 'var(--text-muted)' }}
            >
              {voucher.provider.website.replace(/^https?:\/\//, '')}
              <ExternalLink size={11} strokeWidth={1.5} />
            </a>
          )}
        </header>

        <section className="mb-10 p-6" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px' }}>
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] mb-2" style={{ color: 'var(--text-subtle)' }}>
                Restwert
              </p>
              <p className="text-3xl tracking-tight font-medium">
                {formatCurrency(voucher.remainingValue, voucher.currency)}
              </p>
              {remaining < original && (
                <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                  von {formatCurrency(voucher.originalValue, voucher.currency)} ursprünglich
                </p>
              )}
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] mb-2" style={{ color: 'var(--text-subtle)' }}>
                Ablauf
              </p>
              <p className="text-base font-medium">
                {voucher.expiryDate ? formatDate(voucher.expiryDate) : '— kein Ablaufdatum'}
              </p>
              {days !== null && days >= 0 && (
                <p className="text-[11px] mt-1" style={{ color: colors.fg }}>
                  in {days} Tag{days === 1 ? '' : 'en'}
                </p>
              )}
            </div>
          </div>

          {remaining < original && (
            <div className="h-1 rounded-full overflow-hidden mb-6" style={{ background: 'var(--border)' }}>
              <div className="h-full transition-all" style={{ width: `${usedPct}%`, background: 'var(--accent)' }} />
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-md" style={{ background: 'var(--bg-subtle)' }}>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase tracking-[0.2em] mb-1" style={{ color: 'var(--text-subtle)' }}>Code</p>
                <p className="mono text-sm truncate">{voucher.code}</p>
              </div>
              <button
                onClick={() => copy(voucher.code, 'Code')}
                className="p-2 rounded hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors flex-shrink-0"
                aria-label="Code kopieren"
              >
                <Copy size={14} strokeWidth={1.6} />
              </button>
            </div>

            {voucher.pin && (
              <div className="flex items-center justify-between p-3 rounded-md" style={{ background: 'var(--bg-subtle)' }}>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-[0.2em] mb-1" style={{ color: 'var(--text-subtle)' }}>PIN</p>
                  <p className="mono text-sm truncate">{showPin ? voucher.pin : '••••••••'}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setShowPin(!showPin)} className="p-2 rounded hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors">
                    {showPin ? <EyeOff size={14} strokeWidth={1.6} /> : <Eye size={14} strokeWidth={1.6} />}
                  </button>
                  <button onClick={() => copy(voucher.pin!, 'PIN')} className="p-2 rounded hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors">
                    <Copy size={14} strokeWidth={1.6} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {!isClosed && (
          <section className="mb-10">
            <p className="text-xs uppercase tracking-[0.2em] mb-4" style={{ color: 'var(--text-subtle)' }}>
              §02 — aktionen
            </p>
            {!redeemMode ? (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setRedeemMode(true)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm transition-all hover:opacity-90"
                  style={{ background: 'var(--text)', color: 'var(--bg)', borderRadius: '6px' }}
                >
                  <Check size={14} strokeWidth={1.8} />
                  Einlösen
                </button>
                <Link
                  href={`/vouchers/${voucher.id}/edit`}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm transition-colors"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '6px' }}
                >
                  Bearbeiten
                </Link>
                <button
                  onClick={handleDelete}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm transition-colors ml-auto"
                  style={{ color: 'var(--danger)', border: '1px solid var(--border)', borderRadius: '6px' }}
                >
                  <Trash2 size={13} strokeWidth={1.6} />
                  Löschen
                </button>
              </div>
            ) : (
              <div className="p-5" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '8px' }}>
                <p className="text-sm mb-4">Wie viel möchtest du einlösen?</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    placeholder={`max. ${remaining.toFixed(2)}`}
                    value={redeemAmount}
                    onChange={(e) => setRedeemAmount(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm bg-transparent outline-none"
                    style={{ border: '1px solid var(--border)', borderRadius: '6px' }}
                  />
                  <button
                    onClick={() => setRedeemAmount(remaining.toString())}
                    className="px-3 py-2 text-xs"
                    style={{ border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-muted)' }}
                  >
                    Alles
                  </button>
                </div>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handleRedeem}
                    disabled={redeem.isPending}
                    className="px-4 py-2 text-sm flex-1"
                    style={{ background: 'var(--text)', color: 'var(--bg)', borderRadius: '6px' }}
                  >
                    {redeem.isPending ? 'Wird eingelöst...' : 'Bestätigen'}
                  </button>
                  <button
                    onClick={() => { setRedeemMode(false); setRedeemAmount(''); }}
                    className="px-4 py-2 text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {voucher.reminders && voucher.reminders.length > 0 && (
          <section className="mb-10">
            <p className="text-xs uppercase tracking-[0.2em] mb-4" style={{ color: 'var(--text-subtle)' }}>
              §03 — erinnerungen
            </p>
            <div className="space-y-2">
              {voucher.reminders.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-3 text-sm"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '6px' }}
                >
                  <div className="flex items-center gap-3">
                    <Bell size={13} strokeWidth={1.5} style={{ color: r.sent ? 'var(--success)' : 'var(--text-muted)' }} />
                    <span>{formatDate(r.remindAt)}</span>
                    <span className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                      {r.channel}
                    </span>
                  </div>
                  <span className="text-[11px]" style={{ color: r.sent ? 'var(--success)' : 'var(--text-subtle)' }}>
                    {r.sent ? 'Gesendet' : 'Geplant'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {voucher.redemptionHistory && voucher.redemptionHistory.length > 0 && (
          <section className="mb-10">
            <p className="text-xs uppercase tracking-[0.2em] mb-4" style={{ color: 'var(--text-subtle)' }}>
              §04 — einlösungs-historie
            </p>
            <div className="space-y-2">
              {voucher.redemptionHistory.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-3 text-sm"
                  style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: '6px' }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>{formatDate(r.redeemedAt)}</span>
                  <span className="font-medium">{formatCurrency(r.amount, voucher.currency)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {voucher.notes && (
          <section className="mb-10">
            <p className="text-xs uppercase tracking-[0.2em] mb-4" style={{ color: 'var(--text-subtle)' }}>
              §05 — notiz
            </p>
            <p className="serif text-lg leading-relaxed">{voucher.notes}</p>
          </section>
        )}
      </div>
    </AppShell>
  );
}
