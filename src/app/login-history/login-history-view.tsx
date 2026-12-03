'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  LogIn,
  Smartphone,
  ShieldAlert,
  KeyRound,
  Fingerprint,
  Mail,
  Lock,
  ChevronLeft,
  Clock,
  Globe,
  MapPin,
  AlertTriangle,
  CheckCircle,
  X,
} from 'lucide-react';

function formatDistanceToNow(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'baru saja';
  if (diffMin < 60) return `${diffMin} menit yang lalu`;
  if (diffHour < 24) return `${diffHour} jam yang lalu`;
  if (diffDay < 30) return `${diffDay} hari yang lalu`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth} bulan yang lalu`;
  return `${Math.floor(diffMonth / 12)} tahun yang lalu`;
}

interface LogEntry {
  id: string;
  action: string;
  state: 'ok' | 'failed' | 'new';
  description: string;
  device: string;
  ip: string;
  location: string;
  createdAt: Date;
}

interface LoginHistoryViewProps {
  logs: LogEntry[];
}

function getIcon(action: string): React.ReactNode {
  switch (action) {
    case 'SIGNED_IN':
      return (
        <span className="relative">
          <LogIn className="h-4 w-4 flex-shrink-0 text-emerald-400" />
          <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        </span>
      );
    case 'FAILED_LOGIN':
      return <ShieldAlert className="h-4 w-4 flex-shrink-0 text-rose-400" />;
    case 'PASSWORD_CHANGED':
      return <KeyRound className="h-4 w-4 flex-shrink-0 text-amber-400" />;
    case 'PASSKEY_ADDED':
      return <Fingerprint className="h-4 w-4 flex-shrink-0 text-[#8CB5F8]" />;
    case 'EMAIL_VERIFIED':
      return <Mail className="h-4 w-4 flex-shrink-0 text-blue-400" />;
    case 'TWO_FACTOR_ENABLED':
    case 'TWO_FACTOR_DISABLED':
      return <Lock className="h-4 w-4 flex-shrink-0 text-violet-400" />;
    default:
      return <LogIn className="h-4 w-4 flex-shrink-0 text-slate-400" />;
  }
}

function getStateBadge(state: LogEntry['state']) {
  switch (state) {
    case 'ok':
      return (
        <span className="rounded bg-emerald-400/10 text-emerald-200 px-1.5 py-0.5 text-[10px] font-medium flex items-center gap-1">
          <CheckCircle className="h-2.5 w-2.5" /> success
        </span>
      );
    case 'failed':
      return (
        <span className="rounded bg-rose-400/10 text-rose-200 px-1.5 py-0.5 text-[10px] font-medium flex items-center gap-1">
          <X className="h-2.5 w-2.5" /> failed
        </span>
      );
    case 'new':
      return (
        <span className="rounded bg-[#8CB5F8]/15 text-[#8CB5F8] px-1.5 py-0.5 text-[10px] font-medium flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#8CB5F8] animate-pulse" /> new device
        </span>
      );
  }
}

function LogRow({ log, index }: { log: any; index: number }) {
  const [visible, setVisible] = useState(false);
  const rowRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), index * 50);
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <li
      ref={rowRef}
      className={`flex items-center justify-between gap-3 px-4 py-3 transition-all duration-500 ease-out ${
        visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
      } hover:bg-white/[0.02] rounded-xl -mx-4 px-4 group`}
      style={{ willChange: 'opacity, transform' }}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className={`relative flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-xl bg-white/[0.05] transition-all duration-300 group-hover:scale-110 group-hover:bg-white/[0.08]`}>
          {getIcon(log.action)}
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-slate-200">{log.description}</span>
            {getStateBadge(log.state)}
          </span>
          <span className="block truncate text-[11px] text-slate-400 flex items-center gap-1.5">
            <Globe className="h-3 w-3 opacity-60 group-hover:opacity-100 transition-opacity" />
            <span>{log.device}</span>
            {log.ip && <><MapPin className="h-3 w-3 opacity-60" /> <span className="text-slate-500">{log.ip}</span></>}
            {log.location && <><MapPin className="h-3 w-3 opacity-60" /> <span className="text-slate-500">{log.location}</span></>}
          </span>
        </span>
      </span>
      <span className="flex-shrink-0 text-[11px] text-slate-400 opacity-80 group-hover:opacity-100 transition-opacity">
        {formatDistanceToNow(new Date(log.createdAt))}
      </span>
    </li>
  );
}

interface LogEntry {
  id: string;
  action: string;
  state: 'ok' | 'failed' | 'new';
  description: string;
  device: string;
  ip: string;
  location: string;
  createdAt: Date;
}

interface LoginHistoryViewProps {
  logs: LogEntry[];
}

export default function LoginHistoryView({ logs }: LoginHistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'failed' | 'new'>('all');
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((log) => log.state === filter);
  }, [logs, filter]);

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
              <svg className="h-5 w-5 text-[#8CB5F8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="22 3 2 3 10 12.46 10 12.46 2 3" />
              </svg>
            </div>
            <p className="mt-4 text-sm text-slate-400">Memuat riwayat...</p>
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
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Security</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Login history</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Sign-ins, failed attempts and new devices from the last 90 days.</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1 animate-slide-up" role="group" aria-label="Filter login history">
          {['all', 'failed', 'new'].map((f, i) => (
            <button
              key={f}
              type="button"
              className={`env-tab ${filter === f ? 'is-active' : ''} transition-all duration-200 flex items-center gap-1.5`}
              onClick={() => setFilter(f as 'all' | 'failed' | 'new')}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              {f === 'all' && <span className="h-3.5 w-3.5 flex items-center justify-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5"><polygon points="22 3 2 3 10 12.46 10 12.46 2 3" /></svg></span>}
              {f === 'failed' && <X className="h-3.5 w-3.5" />}
              {f === 'new' && (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              )}
              {f === 'all' && 'All events'}
              {f === 'failed' && 'Failed only'}
              {f === 'new' && 'New devices'}
            </button>
          ))}
        </div>

        <section className="panel mt-3 overflow-hidden animate-slide-up">
          <ul className="divide-y divide-white/[0.06]" role="list">
            {filteredLogs.map((log, index) => (
              <li key={log.id} style={{ animationDelay: `${index * 30}ms` }}>
                <LogRow log={log} index={index} />
              </li>
            ))}
            {filteredLogs.length === 0 && (
              <li className="px-4 py-12 text-center animate-fade-in">
                <div className="mx-auto h-12 w-12 rounded-full border border-slate-700 bg-white/[0.03] flex items-center justify-center mb-3">
                  <ShieldAlert className="h-6 w-6 text-slate-500" />
                </div>
                <p className="text-slate-400">No events match this filter.</p>
                <p className="text-xs text-slate-500 mt-1">Try changing the filter or check back later.</p>
              </li>
            )}
          </ul>
          <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-400 flex items-center gap-2">
            <Clock className="h-3.5 w-3.5" />
            Kept for 90 days. Export the full trail from the audit log.
          </div>
        </section>
      </main>
    </div>
  );
}