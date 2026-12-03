'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Check,
  ChevronRight,
  AlertTriangle,
  Bell,
  Mail,
  Shield,
} from 'lucide-react';
import { updateSecurityNotification, updateInAppNotifications } from '@/actions/auth';

interface AlertItem {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
  required: boolean;
}

interface SecurityAlertsViewProps {
  initialData: {
    email: string;
    emailVerified: boolean;
    alerts: Array<{
      key: string;
      label: string;
      description: string;
      enabled: boolean;
      required: boolean;
    }>;
    inAppNotifications: boolean;
  };
  onUpdateAlert: (key: string, enabled: boolean) => Promise<{ success: boolean; error?: string }>;
  onUpdateInApp: (enabled: boolean) => Promise<{ success: boolean; error?: string }>;
}

function AlertRow({ alert, index, onToggle }: { alert: any; index: number; onToggle: (key: string, enabled: boolean) => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), index * 80);
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <li className={`flex items-start justify-between gap-4 px-4 py-3 transition-all duration-500 ease-out ${
      visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
    } hover:bg-white/[0.02] rounded-xl -mx-4 px-4 group`} style={{ willChange: 'opacity, transform', animationDelay: `${index * 80}ms` }}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-slate-200">{alert.label}</span>
        <span className="block text-[11px] text-slate-400 mt-0.5">{alert.description}</span>
      </span>
      <div className="flex items-center gap-3 flex-shrink-0">
        <input
          type="checkbox"
          checked={alert.enabled}
          onChange={(e) => onToggle(alert.key, e.target.checked)}
          disabled={alert.required}
          className="h-5 w-5 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        />
        {alert.required && (
          <span className="text-[10px] text-slate-500 font-medium whitespace-nowrap">always on</span>
        )}
      </div>
    </li>
  );
}

export default function SecurityAlertsView({ initialData, onUpdateAlert, onUpdateInApp }: {
  initialData: {
    email: string;
    emailVerified: boolean;
    alerts: Array<{ key: string; label: string; description: string; enabled: boolean; required: boolean }>;
    inAppNotifications: boolean;
  };
  onUpdateAlert: (key: string, enabled: boolean) => Promise<{ success: boolean; error?: string }>;
  onUpdateInApp: (enabled: boolean) => Promise<{ success: boolean; error?: string }>;
}) {
  const [alerts, setAlerts] = useState(initialData.alerts);
  const [inAppNotifications, setInAppNotifications] = useState(initialData.inAppNotifications);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  async function handleToggleAlert(key: string, enabled: boolean) {
    const alert = alerts.find(a => a.key === key);
    if (!alert) return;
    if (alert.required && !enabled) return;

    const optimistic = alerts.map(a => a.key === key ? { ...a, enabled } : a);
    setAlerts(optimistic);

    try {
      const res = await updateSecurityNotification(key, enabled);
      if (res.error) {
        setAlerts(alerts); // rollback
        window.alert(res.error);
      }
    } catch (err) {
      setAlerts(alerts); // rollback
      window.alert('Gagal memperbarui preferensi.');
    }
  }

  async function handleToggleInApp(enabled: boolean) {
    const prev = inAppNotifications;
    setInAppNotifications(enabled);
    try {
      const res = await updateInAppNotifications(enabled);
      if (res.error) {
        setInAppNotifications(prev);
        window.alert(res.error);
      }
    } catch (err) {
      setInAppNotifications(prev);
      window.alert('Gagal memperbarui preferensi.');
    }
  }

  if (!mounted) {
    return (
      <div className="min-h-screen text-white antialiased">
        <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4 animate-slide-down">
          <nav className="nav-pill flex h-12 w-full max-w-3xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
            </Link>
            <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <span className="h-3.5 w-3.5">←</span>
              Account
            </Link>
          </nav>
        </header>
        <main className="relative z-10 mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-6">
          <div className="panel animate-fade-in text-center py-12">
            <div className="mx-auto h-10 w-10 rounded-full border border-[#8CB5F8]/30 bg-[#8CB5F8]/10 flex items-center justify-center animate-spin-slow">
              <Bell className="h-5 w-5 text-[#8CB5F8]" />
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
        <nav className="nav-pill flex h-12 w-full max-w-3xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
            <span className="h-3.5 w-3.5">←</span>
            Account
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-stagger-in">
          <div className="animate-fade-in-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Alerts</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Security alerts</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">The messages we send when something important changes.</p>
          </div>
        </div>

        <div className="mt-6 space-y-4 animate-stagger-in">
          <section className="panel overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#8CB5F8]" />
                Alerts
              </h2>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                always on
              </span>
            </div>
            <ul className="divide-y divide-white/[0.06]" role="list">
              {alerts.map((alert, index) => (
                <li key={alert.key} style={{ animationDelay: `${index * 80}ms` }}>
                  <AlertRow alert={alert} index={index} onToggle={(key, enabled) => handleToggleAlert(key, enabled)} />
                </li>
              ))}
            </ul>
          </section>

          <section className="panel overflow-hidden mt-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-400" />
                Delivery
              </h2>
            </div>
            <div className="px-4 py-4">
              <p className="text-[11px] text-slate-400 mb-3">Security alerts are always sent by email. In-app copies can be muted.</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-200">{initialData.email}</span>
                <span className="rounded bg-emerald-400/10 text-emerald-200 px-1.5 py-0.5 text-[10px] font-medium">verified</span>
                <Link href="/change-email" className="text-xs text-slate-400 underline-offset-2 transition hover:text-white hover:underline">Change</Link>
              </div>
              <label className="mt-4 flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inAppNotifications}
                  onChange={(e) => handleToggleInApp(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30 transition-all duration-200"
                />
                Also show security alerts in the in-app notification centre
              </label>
            </div>
          </section>
        </div>

        <div className="grid content-start gap-4">
          <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '200ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                Note
              </h2>
            </div>
            <div className="px-4 py-4 text-[11px] leading-relaxed text-slate-400">
              These six alerts cannot be turned off. They are the difference between noticing a breach in minutes and noticing it in months.
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}