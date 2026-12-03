'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Mail,
  Bell,
  Check,
  Shield,
} from 'lucide-react';
import { updateNotificationPreference } from '@/actions/auth';

interface NotificationItem {
  key: string;
  label: string;
  description: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
}

interface NotificationPreferencesViewProps {
  initialNotifications: Array<{
    key: string;
    label: string;
    description: string;
    emailEnabled: boolean;
    inAppEnabled: boolean;
  }>;
  onUpdate: (key: string, type: 'email' | 'inApp', enabled: boolean) => Promise<{ success: boolean; error?: string }>;
}

export default function NotificationPreferencesView({ initialNotifications, onUpdate }: NotificationPreferencesViewProps) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  async function handleToggle(key: string, type: 'email' | 'inApp', enabled: boolean) {
    const optimistic = notifications.map(n => n.key === key ? { ...n, [`${type}Enabled`]: enabled } : n);
    setNotifications(optimistic);

    try {
      const res = await updateNotificationPreference(key, enabled ? 'email' : 'inApp', enabled);
      if (res.error) {
        // rollback
        setNotifications(notifications);
        alert(res.error);
      }
    } catch (err) {
      // rollback
      setNotifications(notifications);
      alert('Gagal memperbarui preferensi.');
    }
  }

  if (!mounted) {
    return (
      <div className="min-h-screen text-white antialiased">
        <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4 animate-slide-down">
          <nav className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
            </Link>
            <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <span className="h-3.5 w-3.5">←</span>
              Account
            </Link>
          </nav>
        </header>
        <main className="relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6">
          <div className="panel animate-fade-in text-center py-12">
            <div className="mx-auto h-10 w-10 rounded-full border border-[#8CB5F8]/30 bg-[#8CB5F8]/10 flex items-center justify-center animate-spin-slow">
              <Mail className="h-5 w-5 text-[#8CB5F8]" />
            </div>
            <p className="mt-4 text-sm text-slate-400">Memuat preferensi...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-white antialiased animate-fade-in-up">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4 animate-slide-down">
        <nav className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
            <span className="h-3.5 w-3.5">←</span>
            Account
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-stagger-in">
          <div className="animate-fade-in-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Notifications</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Notification preferences</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Choose what reaches your inbox and what stays in the app.</p>
          </div>
        </div>

        <section className="panel mt-6 overflow-hidden animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#8CB5F8]" />
              Email and in-app
            </h2>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              saved automatically
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-2 text-[11px] uppercase tracking-wider text-slate-400">
            <span>Notification</span>
            <span className="flex flex-shrink-0 items-center gap-6">
              <span className="w-4 text-center">Email</span>
              <span className="w-4 text-center">App</span>
            </span>
          </div>
          <ul className="divide-y divide-white/[0.06]">
            {notifications.map((notification, index) => {
              return (
                <li key={notification.key} className="flex items-start justify-between gap-4 px-4 py-3 transition-all duration-500 ease-out hover:bg-white/[0.02] rounded-xl -mx-4 px-4 group" style={{ animationDelay: `${index * 80}ms` }}>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-200">{notification.label}</span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">{notification.description}</span>
                  </span>
                  <span className="flex flex-shrink-0 items-center gap-6 pt-0.5">
                    <input
                      type="checkbox"
                      checked={notification.emailEnabled}
                      onChange={(e) => handleToggle(notification.key, 'email', e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30 transition-all duration-200"
                      aria-label={`Email for ${notification.label}`}
                    />
                    <input
                      type="checkbox"
                      checked={notification.inAppEnabled}
                      onChange={(e) => handleToggle(notification.key, 'inApp', e.target.checked)}
                      className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30 transition-all duration-200"
                      aria-label={`In-app for ${notification.label}`}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-400 flex items-center gap-2">
            <Shield className="h-3.5 w-3.5" />
            Security alerts are managed separately and cannot be muted.
          </div>
        </section>
      </main>
    </div>
  );
}