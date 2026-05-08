'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { ArrowRight, Ticket } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Passwort muss mindestens 8 Zeichen lang sein');
      return;
    }
    setLoading(true);
    try {
      await register(email, name, password);
      toast.success('Konto erstellt — willkommen!');
      router.push('/vouchers');
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Registrierung fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 sm:p-12">
      <form onSubmit={submit} className="w-full max-w-sm animate-fade-up">
        <div className="flex items-center gap-2.5 mb-12">
          <Ticket size={18} style={{ color: 'var(--accent)' }} strokeWidth={1.5} />
          <span className="font-medium tracking-tight">VoucherVault</span>
        </div>

        <p className="text-xs uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-subtle)' }}>
          Konto erstellen
        </p>
        <h2 className="text-3xl tracking-tight mb-10">
          Lass uns <span className="serif">starten</span>.
        </h2>

        <div className="space-y-5">
          <Field label="Name" type="text" value={name} onChange={setName} required />
          <Field label="E-Mail" type="email" value={email} onChange={setEmail} required autoComplete="email" />
          <Field label="Passwort" type="password" value={password} onChange={setPassword} required autoComplete="new-password" />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-8 w-full group flex items-center justify-between px-5 py-3.5 text-sm transition-all disabled:opacity-50"
          style={{ background: 'var(--text)', color: 'var(--bg)', borderRadius: '6px' }}
        >
          <span>{loading ? 'Wird erstellt...' : 'Konto erstellen'}</span>
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </button>

        <p className="mt-8 text-sm" style={{ color: 'var(--text-muted)' }}>
          Bereits registriert?{' '}
          <Link href="/login" className="underline underline-offset-4" style={{ color: 'var(--text)' }}>
            Anmelden
          </Link>
        </p>
      </form>
    </div>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
  ...rest
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  [key: string]: any;
}) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-0 py-2.5 bg-transparent border-0 border-b text-base outline-none transition-colors focus:border-current"
        style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
        {...rest}
      />
    </label>
  );
}
