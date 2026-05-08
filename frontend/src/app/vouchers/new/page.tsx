'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useCreateVoucher } from '@/hooks/use-vouchers';
import { AppShell } from '@/components/layout/app-shell';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function NewVoucherPage() {
  const router = useRouter();
  const create = useCreateVoucher();

  const [code, setCode] = useState('');
  const [pin, setPin] = useState('');
  const [originalValue, setOriginalValue] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [expiryDate, setExpiryDate] = useState('');
  const [providerName, setProviderName] = useState('');
  const [notes, setNotes] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create.mutateAsync({
        code,
        pin: pin || undefined,
        originalValue: parseFloat(originalValue),
        currency,
        expiryDate: expiryDate || undefined,
        notes: notes || undefined,
      });
      toast.success('Gutschein hinzugefügt');
      router.push('/vouchers');
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Fehler beim Speichern');
    }
  };

  return (
    <AppShell>
      <div className="px-8 py-10 max-w-2xl mx-auto animate-fade-up">
        <Link
          href="/vouchers"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] mb-8 transition-colors"
          style={{ color: 'var(--text-subtle)' }}
        >
          <ArrowLeft size={12} strokeWidth={1.6} />
          Zurück
        </Link>

        <header className="mb-12">
          <p className="text-xs uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-subtle)' }}>
            Neu anlegen
          </p>
          <h1 className="text-4xl tracking-tight">
            Ein neuer <span className="serif">Gutschein</span>.
          </h1>
        </header>

        <form onSubmit={submit} className="space-y-8">
          <Field label="Code" value={code} onChange={setCode} placeholder="z.B. WSCH-4721-XKBQ" required mono />
          <Field label="PIN (optional)" value={pin} onChange={setPin} placeholder="z.B. 1234" type="password" mono />

          <div className="grid grid-cols-2 gap-6">
            <Field label="Wert" value={originalValue} onChange={setOriginalValue} placeholder="50.00" type="number" required />
            <SelectField
              label="Währung"
              value={currency}
              onChange={setCurrency}
              options={[
                { value: 'EUR', label: 'EUR €' },
                { value: 'USD', label: 'USD $' },
                { value: 'GBP', label: 'GBP £' },
                { value: 'CHF', label: 'CHF' },
              ]}
            />
          </div>

          <Field label="Ablaufdatum (optional)" value={expiryDate} onChange={setExpiryDate} type="date" />
          <Field label="Anbieter" value={providerName} onChange={setProviderName} placeholder="z.B. Wunschgutschein" />

          <label className="block">
            <span className="block text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
              Notiz (optional)
            </span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-0 py-2.5 bg-transparent border-0 border-b text-base outline-none transition-colors focus:border-current resize-none"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            />
          </label>

          <div className="pt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={create.isPending}
              className="group flex items-center gap-3 px-6 py-3 text-sm transition-all disabled:opacity-50"
              style={{ background: 'var(--text)', color: 'var(--bg)', borderRadius: '6px' }}
            >
              <span>{create.isPending ? 'Wird gespeichert...' : 'Gutschein speichern'}</span>
              <ArrowRight size={14} strokeWidth={1.8} className="transition-transform group-hover:translate-x-0.5" />
            </button>
            <Link href="/vouchers" className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Abbrechen
            </Link>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  required,
  placeholder,
  mono,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
        {label}
      </span>
      <input
        type={type}
        step={type === 'number' ? '0.01' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className={`w-full px-0 py-2.5 bg-transparent border-0 border-b text-base outline-none transition-colors focus:border-current ${mono ? 'mono' : ''}`}
        style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-0 py-2.5 bg-transparent border-0 border-b text-base outline-none transition-colors focus:border-current"
        style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
