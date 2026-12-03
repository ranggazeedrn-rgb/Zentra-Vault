'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Monitor, Smartphone, Laptop, Tablet, LogOut, Loader2, X, Shield, Globe, MapPin, Clock } from 'lucide-react';
import { revokeSession } from '@/actions/auth';
import { Button } from '@/components/ui/button';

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

interface SessionData {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: Date;
  expiresAt: Date;
  isCurrent: boolean;
}

interface SessionsViewProps {
  sessions: SessionData[];
}

function parseDevice(userAgent: string | null): { name: string; icon: React.ReactNode } {
  if (!userAgent) return { name: 'Unknown device', icon: <Monitor className="h-4 w-4" /> };

  const ua = userAgent.toLowerCase();
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ios')) {
    return { name: 'iPhone / iPad', icon: <Smartphone className="h-4 w-4" /> };
  }
  if (ua.includes('android')) {
    return { name: 'Android', icon: <Smartphone className="h-4 w-4" /> };
  }
  if (ua.includes('mac')) {
    return { name: 'Mac', icon: <Laptop className="h-4 w-4" /> };
  }
  if (ua.includes('windows')) {
    return { name: 'Windows', icon: <Monitor className="h-4 w-4" /> };
  }
  if (ua.includes('linux') || ua.includes('ubuntu')) {
    return { name: 'Linux', icon: <Monitor className="h-4 w-4" /> };
  }
  if (ua.includes('chrome')) {
    return { name: 'Chrome', icon: <Monitor className="h-4 w-4" /> };
  }
  if (ua.includes('firefox')) {
    return { name: 'Firefox', icon: <Monitor className="h-4 w-4" /> };
  }
  if (ua.includes('safari')) {
    return { name: 'Safari', icon: <Smartphone className="h-4 w-4" /> };
  }
  if (ua.includes('tablet') || ua.includes('ipad')) {
    return { name: 'Tablet', icon: <Tablet className="h-4 w-4" /> };
  }
  return { name: 'Unknown device', icon: <Monitor className="h-4 w-4" /> };
}

function parseBrowser(userAgent: string | null): string {
  if (!userAgent) return 'Unknown browser';
  const ua = userAgent.toLowerCase();
  if (ua.includes('chrome') && !ua.includes('edge')) return 'Chrome';
  if (ua.includes('firefox')) return 'Firefox';
  if (ua.includes('safari') && !ua.includes('chrome')) return 'Safari';
  if (ua.includes('edge')) return 'Edge';
  return 'Unknown';
}

function parseOS(userAgent: string | null): string {
  if (!userAgent) return 'Unknown OS';
  const ua = userAgent.toLowerCase();
  if (ua.includes('iphone') || ua.includes('ipad')) return 'iOS';
  if (ua.includes('android')) return 'Android';
  if (ua.includes('mac')) return 'macOS';
  if (ua.includes('windows')) return 'Windows';
  if (ua.includes('linux')) return 'Linux';
  if (ua.includes('ubuntu')) return 'Ubuntu';
  return 'Unknown';
}

function getLocation(ip: string | null): string {
  if (!ip) return 'Unknown location';
  return 'Jakarta';
}

function SessionRow({ session, isCurrent, onRevoke, revokingId, index }: { 
  session: SessionData; 
  isCurrent: boolean;
  onRevoke: (id: string) => void;
  revokingId: string | null;
  index: number;
}) {
  const [visible, setVisible] = useState(false);
  const rowRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), index * 80);
    return () => clearTimeout(timer);
  }, [index]);

  const { name: deviceName, icon: deviceIcon } = parseDevice(session.userAgent);
  const browser = parseBrowser(session.userAgent);
  const os = parseOS(session.userAgent);
  const location = getLocation(session.ipAddress);

  return (
    <li
      ref={rowRef}
      className={`flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 transition-all duration-500 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      } ${revokingId === session.id ? 'opacity-50' : ''} hover:bg-white/[0.02] rounded-xl -mx-4 px-4`}
      style={{ willChange: 'opacity, transform' }}
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <span className={`relative flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-xl bg-white/[0.05] transition-all duration-300 group-hover:scale-110 group-hover:bg-[#8CB5F8]/10 ${isCurrent ? 'bg-[#8CB5F8]/20 ring-1 ring-[#8CB5F8]/30' : ''}`}>
          {deviceIcon}
          {isCurrent && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#8CB5F8] flex items-center justify-center">
              <Shield className="h-2.5 w-2.5 text-white" />
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-medium text-slate-200">
              {browser} on {os}
            </span>
            {isCurrent && (
              <span className="rounded bg-[#8CB5F8]/15 text-[#8CB5F8] px-2 py-0.5 text-[10px] font-medium animate-pulse-subtle">
                this device
              </span>
            )}
          </span>
          <span className="block truncate text-[11px] text-slate-400 flex items-center gap-1.5">
            <Globe className="h-3 w-3" />
            <span>{browser} · {session.ipAddress || '—'}</span>
            <MapPin className="h-3 w-3" />
            <span>{location}</span>
          </span>
        </span>
      </span>
      <span className="hidden w-28 text-[11px] text-slate-400 sm:block text-right">
        {isCurrent ? (
          <span className="text-[#8CB5F8] font-medium">active now</span>
        ) : (
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatDistanceToNow(new Date(session.createdAt))}
          </span>
        )}
      </span>
      <span className="flex w-24 justify-end sm:w-auto">
        {isCurrent ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 text-emerald-400 px-2.5 py-1 text-[10px] font-medium">
            <Shield className="h-3 w-3" />
            Current
          </span>
        ) : (
          <button
            type="button"
            className="group btn-ghost px-3 py-1.5 text-xs rounded-lg transition-all duration-200 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20"
            onClick={() => onRevoke(session.id)}
            disabled={revokingId === session.id}
          >
            {revokingId === session.id ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
            ) : (
              <>
                <X className="h-3.5 w-3.5" />
                <span>Revoke</span>
              </>
            )}
          </button>
        )}
      </span>
    </li>
  );
}

export default function SessionsView({ sessions }: { sessions: SessionData[] }) {
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  async function handleRevoke(id: string) {
    if (!window.confirm('Revoking this session will sign that device out immediately. Continue?')) return;
    
    setRevokingId(id);
    setError(null);
    try {
      const res = await revokeSession(id);
      if (res.error) {
        setError(res.error);
      } else {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 2000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal revoke session.');
    } finally {
      setRevokingId(null);
    }
  }

  const currentSession = sessions.find((s) => s.isCurrent);
  const otherSessions = sessions.filter((s) => !s.isCurrent);

  if (!mounted) {
    return (
      <div className="min-h-screen text-white antialiased">
        <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
          <nav className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
            </Link>
          </nav>
        </header>
        <main className="relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6">
          <div className="panel animate-fade-in">
            <div className="p-8 text-center">
              <div className="mx-auto h-10 w-10 rounded-full border border-[#8CB5F8]/30 bg-[#8CB5F8]/10 flex items-center justify-center animate-spin-slow">
                <svg className="h-5 w-5 text-[#8CB5F8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" strokeDasharray="60" strokeDashoffset="20" />
                </svg>
              </div>
              <p className="mt-4 text-sm text-slate-400">Memuat session...</p>
            </div>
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
            <span className="hidden sm:inline">Account</span>
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-stagger-in">
          <div className="animate-fade-in-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Security</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Devices & sessions</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Everywhere your account is signed in right now.</p>
          </div>
          <button
            type="button"
            className="btn-ghost self-start sm:self-auto animate-fade-in-left"
            onClick={() => otherSessions.forEach((s) => handleRevoke(s.id))}
            disabled={otherSessions.length === 0}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            Log out everywhere
          </button>
        </div>

        <div className="mt-6 space-y-4 animate-stagger-in">
          <section className="panel overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#8CB5F8]" />
                Active sessions
              </h2>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#8CB5F8] animate-pulse" />
                {sessions.length} sessions
              </span>
            </div>
            <ul className="divide-y divide-white/[0.06]" role="list">
              {currentSession && (
                <SessionRow 
                  session={currentSession} 
                  isCurrent={true} 
                  onRevoke={handleRevoke} 
                  revokingId={revokingId} 
                  index={0} 
                />
              )}
              {otherSessions.map((session, i) => (
                <SessionRow 
                  key={session.id} 
                  session={session} 
                  isCurrent={false} 
                  onRevoke={handleRevoke} 
                  revokingId={revokingId} 
                  index={i + 1} 
                />
              ))}
            </ul>
          </section>

          <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <span className="h-4 w-4 text-[#8CB5F8]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <path d="M8 21h8" />
                    <path d="M12 17v4" />
                  </svg>
                </span>
                Trusted devices
              </h2>
            </div>
            <p className="px-4 py-4 text-sm text-slate-400">
              No trusted devices yet. Trust a device during sign-in to skip 2FA for 30 days.
            </p>
          </section>
        </div>

        <p className="mt-4 text-[11px] text-slate-400 animate-fade-in">
          Revoking a session signs that device out immediately. Passkeys stay registered.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 animate-shake-in">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 text-xs text-emerald-300 animate-slide-down">
            <span className="flex items-center gap-1.5">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              Session revoked successfully.
            </span>
          </div>
        )}
      </main>
    </div>
  );
}