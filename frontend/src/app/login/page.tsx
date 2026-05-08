'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { ArrowRight, Ticket } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Willkommen zurück');
      router.push('/vouchers');
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Login fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden" style={{ background: 'var(--bg-elevated)', borderRight: '1px solid var(--border)' }}>
        <div className="flex items-center gap-2.5">
          <Ticket size={20} style={{ color: 'var(--accent)' }} strokeWidth={1.5} />
          <span className="font-medium tracking-tight">VoucherVault</span>
        </div>

        <div className="relative z-10 max-w-md animate-fade-up">
          <p className="text-sm uppercase tracking-[0.2em] mb-8" style={{ color: 'var(--text-subtle)' }}>
            §01 — willkommen
          </p>
          <h1 className="text-5xl leading-[1.05] mb-6 tracking-tight">
            Verliere nie wieder <span className="serif text-accent-600 dark:text-accent-400">Geld</span> durch vergessene Gutscheine.
          </h1>
          <p className="text-base leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Sammle alle Gutscheine an einem Ort. Erhalte Erinnerungen bevor sie ablaufen. Behalte den Überblick über Restwerte und Einlösungen.
          </p>
        </div>

        <div className="text-xs flex justify-between" style={{ color: 'var(--text-subtle)' }}>
          <span>v1.0</span>
          <span>Self-hosted • Open source</span>
        </div>

        <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full opacity-30" style={{ background: 'radial-gradient(circle, var(--accent-bg) 0%, transparent 70%)' }} />
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <form onSubmit={submit} className="w-full max-w-sm animate-fade-up">
          <div className="lg:hidden flex items-center gap-2.5 mb-12">
            <Ticket size={18} style={{ color: 'var(--accent)' }} strokeWidth={1.5} />
            <span className="font-medium tracking-tight">VoucherVault</span>
          </div>

          <p className="text-xs uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-subtle)' }}>
            Anmelden
          </p>
          <h2 className="text-3xl tracking-tight mb-10">
            Schön dich <span className="serif">wiederzusehen</span>.
          </h2>

          <div className="space-y-5">
            <Field
              label="E-Mail"
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
              required
            />
            <Field
              label="Passwort"
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-8 w-full group flex items-center justify-between px-5 py-3.5 text-sm transition-all disabled:opacity-50"
            style={{ background: 'var(--text)', color: 'var(--bg)', borderRadius: '6px' }}
          >
            <span>{loading ? 'Wird angemeldet...' : 'Anmelden'}</span>
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </button>

          <p className="mt-8 text-sm" style={{ color: 'var(--text-muted)' }}>
            Noch kein Konto?{' '}
            <Link href="/register" className="underline underline-offset-4" style={{ color: 'var(--text)' }}>
              Jetzt registrieren
            </Link>
          </p>
        </form>
      </div>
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
