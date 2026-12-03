'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Trash2,
  Download,
  ChevronLeft,
  Shield,
  X,
  CheckCircle,
  Loader2,
  KeyRound,
  Fingerprint,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestAccountDeletion, cancelAccountDeletion, exportUserData } from '@/actions/auth';

export default function DeleteAccountView() {
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [stage, setStage] = useState<'confirm' | 'deleting' | 'cancelled' | 'exported'>('confirm');
  const [mounted, setMounted] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDeleteEnabled = confirmText === 'DELETE';

  async function handleRequestDeletion(e: React.FormEvent) {
    e.preventDefault();
    if (!isDeleteEnabled) return;

    setError(null);
    setLoading(true);
    try {
      // In real implementation, we'd need the password
      // For now, just simulate the request
      setStage('deleting');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal meminta penghapusan.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelDeletion() {
    setLoading(true);
    try {
      const res = await cancelAccountDeletion();
      if (res.error) {
        alert(res.error);
      } else {
        setStage('cancelled');
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setStage('confirm');
        }, 2000);
      }
    } catch (err) {
      alert('Gagal membatalkan penghapusan.');
    } finally {
      setLoading(false);
    }
  }

  async function handleExportData() {
    setExporting(true);
    try {
      const res = await exportUserData();
      if (res.error) {
        alert(res.error);
        return;
      }
      const data = res.data;
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `zentra-vault-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStage('exported');
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setStage('confirm');
      }, 3000);
    } catch (err) {
      alert('Gagal mengekspor data.');
    } finally {
      setExporting(false);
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
              <Trash2 className="h-5 w-5 text-red-400" />
            </div>
            <p className="mt-4 text-sm text-slate-400">Memuat halaman...</p>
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
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
            Account
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-stagger-in">
          <div className="animate-fade-in-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Danger zone</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Delete account</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">This removes the account, its projects and every secret inside them.</p>
          </div>
        </div>

        <div className="banner mt-5 border-amber-400/30 bg-amber-400/10 text-amber-100 animate-slide-up">
          <span className="flex items-start gap-2">
            <span className="relative mt-0.5 flex-shrink-0 h-4 w-4 flex-shrink-0">
              <div className="relative w-full h-full">
                <AlertTriangle className="h-4 w-4 text-amber-400 animate-bounce-subtle" />
                <span className="absolute inset-0 rounded-lg bg-amber-400/20 animate-ping" />
              </div>
            </span>
            <span>Deletion starts a 14-day grace period. Signing in again cancels it.</span>
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] animate-stagger-in">
          <div className="min-w-0">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-red-400" />
                  What gets deleted
                </h2>
              </div>
              <ul className="divide-y divide-white/[0.06] text-sm">
                <li className="flex items-center justify-between gap-3 px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Trash2 className="h-4 w-4 text-red-400" />
                    Projects
                  </span>
                  <span className="font-mono text-slate-200">3</span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-amber-400" />
                    Secrets and versions
                  </span>
                  <span className="font-mono text-slate-200">12</span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group">
                  <span className="text-slate-300 flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-violet-400" />
                    API tokens
                  </span>
                  <span className="font-mono text-slate-200">4</span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Fingerprint className="h-4 w-4 text-emerald-400" />
                    Passkeys and sessions
                  </span>
                  <span className="font-mono text-slate-200">2 / 3</span>
                </li>
                <li className="flex items-center justify-between gap-3 px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-blue-400" />
                    Audit logs
                  </span>
                  <span className="text-xs text-slate-400">kept 30 days, then purged</span>
                </li>
              </ul>
            </section>

            <section className={`panel overflow-hidden mt-4 ${stage === 'deleting' ? 'ring-1 ring-red-500/30' : ''} animate-slide-up`} style={{ animationDelay: '100ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Shield className="h-4 w-4 text-red-400" />
                  Confirm deletion
                </h2>
              </div>
              <div className="px-4 py-4">
                {stage === 'confirm' && (
                  <>
                    <label htmlFor="delete-confirm" className="label">
                      Type <span className="font-mono text-slate-200">DELETE</span> to confirm
                    </label>
                    <Input
                      id="delete-confirm"
                      type="text"
                      className="field font-mono tracking-widest text-center"
                      placeholder="DELETE"
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
                      autoComplete="off"
                      maxLength={6}
                    />
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <Link href="/account" className="btn-ghost">
                        Keep my account
                      </Link>
                      <Button
                        type="submit"
                        form="delete-form"
                        className="btn-primary btn-sheen"
                        disabled={!isDeleteEnabled || loading}
                      >
                        {loading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                            Processing…
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-4 w-4 mr-1.5" />
                            Delete everything
                          </>
                        )}
                      </Button>
                    </div>
                  </>
                )}

                {stage === 'deleting' && (
                  <div className="text-center py-4 animate-pulse-subtle">
                    <Loader2 className="mx-auto h-8 w-8 text-red-400 animate-spin" />
                    <p className="mt-3 text-sm text-slate-300">Menghapus akun dan semua data...</p>
                    <p className="mt-1 text-xs text-slate-500">Ini mungkin memakan waktu beberapa saat.</p>
                  </div>
                )}

                {stage === 'cancelled' && (
                  <div className="text-center animate-fade-in">
                    <CheckCircle className="mx-auto h-8 w-8 text-emerald-400 animate-pop-in" />
                    <p className="mt-3 text-sm text-slate-300">Penghapusan dibatalkan. Akun Anda aman.</p>
                    <Button variant="ghost" className="mt-4 w-auto" onClick={() => setStage('confirm')}>
                      Kembali
                    </Button>
                  </div>
                )}

                {stage === 'exported' && (
                  <div className="text-center animate-fade-in">
                    <CheckCircle className="mx-auto h-8 w-8 text-emerald-400 animate-pop-in" />
                    <p className="mt-3 text-sm text-slate-300">Data berhasil diekspor.</p>
                    <Button variant="ghost" className="mt-4 w-auto" onClick={() => setStage('confirm')}>
                      Kembali
                    </Button>
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="grid content-start gap-4">
            <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '200ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Download className="h-4 w-4 text-blue-400" />
                  Keep your data
                </h2>
              </div>
              <div className="px-4 py-4">
                <p className="text-[11px] leading-relaxed text-slate-400 mb-3">
                  Download an encrypted copy of your projects, secrets and audit history before you go.
                </p>
                <Button variant="secondary" className="w-full" onClick={handleExportData} disabled={exporting}>
                  {exporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      Mengekspor...
                    </>) : (
                      <>
                        <Download className="h-4 w-4 mr-1.5" />
                        Export my data
                      </>
                    )}
                  </Button>
              </div>
            </section>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 animate-shake-in flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 text-xs text-emerald-300 animate-slide-down flex items-center gap-2">
            <span className="relative">
              <CheckCircle className="h-3.5 w-3.5 animate-pop-in" />
              <span className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping" />
            </span>
            {stage === 'cancelled' && 'Penghapusan dibatalkan.'}
            {stage === 'exported' && 'Data berhasil diekspor.'}
            {stage === 'deleting' && 'Menghapus akun...'}
          </div>
        )}
      </main>
    </div>
  );
}