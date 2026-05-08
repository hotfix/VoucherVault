import { differenceInDays, format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

export function formatCurrency(value: string | number, currency = 'EUR') {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(n);
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return null;
  return format(typeof iso === 'string' ? parseISO(iso) : iso, 'dd. MMM yyyy', { locale: de });
}

export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  return differenceInDays(parseISO(iso), new Date());
}

export type Urgency = 'safe' | 'soon' | 'urgent' | 'expired';

export function getUrgency(iso: string | null | undefined): Urgency {
  const days = daysUntil(iso);
  if (days === null) return 'safe';
  if (days < 0) return 'expired';
  if (days <= 7) return 'urgent';
  if (days <= 30) return 'soon';
  return 'safe';
}

export function urgencyColor(urgency: Urgency) {
  switch (urgency) {
    case 'urgent':
      return { fg: 'var(--danger)', bg: 'var(--danger-bg)', label: 'Dringend' };
    case 'soon':
      return { fg: 'var(--warning)', bg: 'var(--warning-bg)', label: 'Bald' };
    case 'expired':
      return { fg: 'var(--text-subtle)', bg: 'var(--bg-subtle)', label: 'Abgelaufen' };
    default:
      return { fg: 'var(--success)', bg: 'var(--success-bg)', label: 'Aktiv' };
  }
}

export function cn(...classes: (string | false | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}
