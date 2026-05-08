'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { LayoutDashboard, Ticket, Bell, BarChart3, Settings, LogOut, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Laden...</div>
      </div>
    );
  }

  if (!user) return null;

  const nav = [
    { href: '/vouchers', label: 'Übersicht', icon: LayoutDashboard },
    { href: '/vouchers?status=ACTIVE', label: 'Aktiv', icon: Ticket },
    { href: '/reminders', label: 'Erinnerungen', icon: Bell },
    { href: '/analytics', label: 'Analyse', icon: BarChart3 },
  ];

  const initial = (user.name?.[0] ?? user.email[0]).toUpperCase();

  return (
    <div className="min-h-screen flex">
      <aside
        className="w-64 flex-shrink-0 flex flex-col p-6"
        style={{ background: 'var(--bg-elevated)', borderRight: '1px solid var(--border)' }}
      >
        <Link href="/vouchers" className="flex items-center gap-2.5 mb-10 group">
          <Ticket size={18} style={{ color: 'var(--accent)' }} strokeWidth={1.5} />
          <span className="font-medium tracking-tight">VoucherVault</span>
        </Link>

        <button
          onClick={() => router.push('/vouchers/new')}
          className="flex items-center justify-between px-4 py-2.5 mb-8 text-sm transition-all hover:opacity-90"
          style={{ background: 'var(--text)', color: 'var(--bg)', borderRadius: '6px' }}
        >
          <span className="flex items-center gap-2">
            <Plus size={15} strokeWidth={1.8} />
            Neuer Gutschein
          </span>
          <span className="mono text-[10px] opacity-60">⌘N</span>
        </button>

        <nav className="flex-1 -mx-2">
          <p className="px-2 text-[10px] uppercase tracking-[0.2em] mb-3" style={{ color: 'var(--text-subtle)' }}>
            Navigation
          </p>
          {nav.map((item) => {
            const isActive = pathname === item.href.split('?')[0] && !pathname.includes('/new');
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-2 py-2 text-sm rounded-md transition-colors',
                  isActive ? 'bg-stone-100 dark:bg-stone-800' : 'hover:bg-stone-50 dark:hover:bg-stone-900',
                )}
                style={{ color: isActive ? 'var(--text)' : 'var(--text-muted)' }}
              >
                <Icon size={15} strokeWidth={1.6} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="pt-4" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3 px-2 py-2">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium"
              style={{ background: 'var(--accent-bg)', color: 'var(--accent)' }}
            >
              {initial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{user.name}</p>
              <p className="text-[10px] truncate" style={{ color: 'var(--text-subtle)' }}>{user.email}</p>
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              aria-label="Abmelden"
            >
              <LogOut size={14} strokeWidth={1.6} style={{ color: 'var(--text-muted)' }} />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
    </div>
  );
}
