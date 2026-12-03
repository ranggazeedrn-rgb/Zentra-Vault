'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Fingerprint,
  Smartphone,
  KeyRound,
  Plus,
  Trash2,
  ChevronLeft,
  Check,
  Loader2,
  Shield,
  Key,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deletePasskey } from '@/actions/auth';

interface PasskeyData {
  id: string;
  name: string;
  type: 'platform' | 'hardware';
  transport: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

interface PasskeysViewProps {
  initialPasskeys: PasskeyData[];
}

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

function PasskeyRow({ passkey, index, onDelete }: { passkey: PasskeyData; index: number; onDelete: (id: string) => void }) {
  const [visible, setVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), index * 80);
    return () => clearTimeout(timer);
  }, [index]);

  const getIcon = () => {
    if (passkey.type === 'platform') {
      if (passkey.transport === 'internal' || passkey.name.includes('MacBook')) {
        return <span className="h-4 w-4"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /></svg></span>;
      }
      if (passkey.name.includes('iPhone') || passkey.transport === 'hybrid') {
        return <Smartphone className="h-4 w-4" />;
      }
    }
    return <KeyRound className="h-4 w-4" />;
  }

  const getTypeLabel = () => {
    if (passkey.type === 'platform') return 'Platform';
    return 'Hardware';
  };

  async function handleDelete() {
    if (!window.confirm('Hapus passkey ini? Anda tidak bisa menggunakannya lagi untuk masuk.')) return;
    setDeleting(true);
    try {
      const res = await deletePasskey(passkey.id);
      if (res.error) {
        alert(res.error);
      } else {
        // The parent will handle removal via prop callback or we can use router.refresh()
        window.location.reload();
      }
    } catch (err) {
      alert('Gagal menghapus passkey.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <li className={`flex items-center justify-between gap-3 px-4 py-3 transition-all duration-500 ease-out ${
      visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
    } hover:bg-white/[0.02] rounded-xl -mx-4 px-4 group`} style={{ willChange: 'opacity, transform', animationDelay: `${index * 80}ms` }}>
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <span className={`relative flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-xl bg-white/[0.05] transition-all duration-300 group-hover:scale-110 group-hover:bg-[#8CB5F8]/10`}>
          {getIcon()}
        </span>
        <span className="min-w-0">
          <span className="truncate text-sm font-medium text-slate-200">{passkey.name}</span>
          <span className="block truncate text-[11px] text-slate-400 flex items-center gap-2">
            <span className="rounded bg-[#8CB5F8]/10 text-[#8CB5F8] px-1.5 py-0.5 text-[10px] font-medium">{getTypeLabel()}</span>
            <span>· {passkey.transport === 'internal' ? 'internal' : passkey.transport === 'hybrid' ? 'hybrid' : passkey.transport}</span>
            {passkey.type === 'platform' && <span className="rounded bg-emerald-400/10 text-emerald-200 px-1.5 py-0.5 text-[10px] font-medium">synced with iCloud Keychain</span>}
          </span>
        </span>
      </span>
      <span className="hidden w-28 text-[11px] text-slate-400 sm:block text-right">
        {passkey.lastUsedAt ? formatDistanceToNow(new Date(passkey.lastUsedAt)) : 'Never used'}
      </span>
      <span className="flex w-24 justify-end sm:w-auto">
        <button
          type="button"
          className="group btn-ghost px-3 py-1.5 text-xs rounded-lg transition-all duration-200 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20"
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" /> : <Trash2 className="h-3.5 w-3.5" />}
        </button>
      </span>
    </li>
  );
}

export default function PasskeysView({ initialPasskeys }: { initialPasskeys: any[] }) {
  const [passkeys, setPasskeys] = useState(initialPasskeys);
  const [adding, setAdding] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  async function handleAddPasskey() {
    setAdding(true);
    // In real implementation, trigger WebAuthn registration
    setTimeout(() => {
      setAdding(false);
      // Reload to show new passkey
      window.location.reload();
    }, 2000);
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Hapus passkey ini? Anda tidak bisa menggunakannya lagi untuk masuk.')) return;
    try {
      await deletePasskey(id);
      setPasskeys(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      alert('Gagal menghapus passkey.');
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
          <div className="panel animate-fade-in">
            <div className="p-8 text-center">
              <div className="mx-auto h-10 w-10 rounded-full border border-[#8CB5F8]/30 bg-[#8CB5F8]/10 flex items-center justify-center animate-spin-slow">
                <svg className="h-5 w-5 text-[#8CB5F8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <p className="mt-4 text-sm text-slate-400">Memuat passkeys...</p>
            </div>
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
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Passkeys</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Passkeys</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Sign in with Face ID, Touch ID or Windows Hello instead of a password.</p>
          </div>
          <button type="button" className="btn-primary btn-sheen self-start sm:self-auto animate-fade-in-left" onClick={handleAddPasskey} disabled={adding}>
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1.5" />}
            Add passkey
          </button>
        </div>

        <div className="mt-6 space-y-4 animate-stagger-in">
          <section className="panel overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-[#8CB5F8]" />
                Registered passkeys
              </h2>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
                {passkeys.length} devices
              </span>
            </div>
            <ul className="divide-y divide-white/[0.06]" role="list">
              {passkeys.map((passkey, index) => (
                <li key={passkey.id} style={{ animationDelay: `${index * 80}ms` }}>
                  <PasskeyRow passkey={passkey} index={index} onDelete={handleDelete} />
                </li>
              ))}
            </ul>
            {passkeys.length === 0 && (
              <div className="px-4 py-12 text-center animate-fade-in">
                <span className="mx-auto h-12 w-12 rounded-full border border-slate-700 bg-white/[0.03] flex items-center justify-center mb-3">
                  <Key className="h-6 w-6 text-slate-500" />
                </span>
                <p className="text-slate-400">No passkeys yet.</p>
                <p className="text-xs text-slate-500 mt-1">Add your first passkey to sign in without a password.</p>
              </div>
            )}
          </section>

          <section id="passkey-panel" className="panel mt-4 overflow-hidden animate-slide-up" style={{ animationDelay: '100ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Key className="h-4 w-4 text-[#8CB5F8]" />
                Add a passkey
              </h2>
              <span className="text-[11px] text-slate-400">secure prompt</span>
            </div>
            <div className="px-4 py-6 text-center">
              <Fingerprint className="mx-auto h-6 w-6 text-[#8CB5F8] animate-bounce-subtle" />
              <p className="mt-3 text-sm text-slate-200">Waiting for your device…</p>
              <p className="mt-1 text-[11px] text-slate-400">Use Touch ID, Face ID or your security key to finish.</p>
              <Button variant="ghost" size="sm" className="mt-4" onClick={() => {}}>
                Cancel
              </Button>
            </div>
          </section>
        </div>

        <div className="grid content-start gap-4 animate-stagger-in">
          <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '200ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-400" />
                Fallback
              </h2>
            </div>
            <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
              {[
                { title: 'Password + TOTP still work', desc: 'Passkeys are an addition, not a replacement.' },
                { title: 'Stored on your device', desc: 'The server only keeps the public key.' },
                { title: 'Remove anytime', desc: 'Deleting a passkey never locks you out.' },
              ].map((item, i) => (
                <li key={item.title} className="px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group" style={{ animationDelay: `${i * 80}ms` }}>
                  <span className="block text-sm text-slate-200 group-hover:text-white">{item.title}</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5 group-hover:text-slate-300">{item.desc}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}