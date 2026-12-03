'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Shield,
  KeyRound,
  LifeBuoy,
  Clock,
  AlertCircle,
  CheckCircle,
  X,
  ChevronLeft,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  verifyRecoveryCodeForTwoFactorReset,
  requestTwoFactorReset,
  cancelTwoFactorReset,
} from '@/actions/auth';

export default function TwoFactorResetView() {
  const [step, setStep] = useState<'recovery' | 'delayed' | 'admin'>('recovery');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resetPending, setResetPending] = useState(false);
  const [resetExpiresAt, setResetExpiresAt] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState<string>('24:00:00');

  useEffect(() => {
    if (step === 'delayed' && resetExpiresAt) {
      const interval = setInterval(() => {
        const now = new Date();
        const diff = new Date(resetExpiresAt).getTime() - now.getTime();
        if (diff <= 0) {
          setCountdown('00:00:00');
          clearInterval(interval);
        } else {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setCountdown(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [resetExpiresAt]);

  async function handleRecoveryVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await verifyRecoveryCodeForTwoFactorReset(recoveryCode);
      if (res.error) {
        setError(res.error);
        return;
      }
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        window.location.href = '/account';
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal verifikasi.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestDelayedReset() {
    setError(null);
    setLoading(true);
    try {
      const res = await requestTwoFactorReset();
      if (res.error) {
        setError(res.error);
        return;
      }
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      setResetExpiresAt(expiresAt);
      setResetPending(true);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal meminta reset.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelReset() {
    setError(null);
    setLoading(true);
    try {
      const res = await cancelTwoFactorReset();
      if (res.error) {
        setError(res.error);
        return;
      }
      setResetPending(false);
      setResetExpiresAt(null);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membatalkan reset.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen text-white antialiased">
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
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Two-factor</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Reset two-factor</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Lost the authenticator? There are three ways back in.</p>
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
            <span>Resetting 2FA weakens the account until you enrol a new device. Do it from a network you trust.</span>
          </span>
        </div>

        <div className="mt-4 space-y-4 animate-stagger-in">
          {/* Step 1: Recovery Code */}
          <section className={`panel overflow-hidden ${step === 'recovery' ? 'ring-1 ring-[#8CB5F8]/30' : ''} animate-slide-up`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-400" />
                Recovery code
              </h2>
              <span className="text-[11px] text-slate-400">Method 1 of 3</span>
            </div>
            <div className="px-4 py-4">
              <p className="text-sm text-slate-300 mb-4">Use one of your 10 recovery codes to instantly disable 2FA and sign in.</p>
              <form onSubmit={handleRecoveryVerify} className="space-y-3">
                <div>
                  <label htmlFor="recovery-code" className="label">
                    Recovery code
                  </label>
                  <input
                    id="recovery-code"
                    type="text"
                    inputMode="text"
                    placeholder="XXXX-XXXX"
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, '').replace(/(.{4})/g, '$1-').slice(0, 9))}
                    className="field font-mono tracking-widest"
                    maxLength={9}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Memverifikasi…' : 'Verifikasi & nonaktifkan 2FA'}
                </Button>
              </form>
              {error && (
                <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 animate-shake-in">
                  {error}
                </div>
              )}
            </div>
          </section>

          {/* Step 2: Delayed Reset */}
          <section className={`panel overflow-hidden ${step === 'delayed' ? 'ring-1 ring-amber-400/30' : ''} animate-slide-up`} style={{ animationDelay: '100ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-400" />
                Delayed reset
              </h2>
              <span className="text-[11px] text-slate-400">Method 2 of 3</span>
            </div>
            <div className="px-4 py-4">
              <p className="text-sm text-slate-300 mb-4">Request a reset that takes effect after 24 hours. Any active session can cancel it during that time.</p>
              {!resetPending ? (
                <div className="space-y-3">
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Takes effect after 24 hours. Any active session can cancel it.
                  </p>
                  <Button onClick={handleRequestDelayedReset} className="w-full" disabled={loading}>
                    {loading ? 'Memproses…' : 'Request reset'}
                  </Button>
                </div>
              ) : (
                <div className="space-y-3 animate-fade-in">
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-400 animate-pulse" />
                      <div>
                        <p className="text-sm text-amber-200 font-medium">Reset scheduled</p>
                        <p className="text-[11px] text-amber-300">Takes effect in <span className="font-mono font-medium">{countdown}</span></p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" className="flex-1" onClick={handleCancelReset} disabled={loading}>
                      <X className="h-3.5 w-3.5 mr-1.5" />
                      Cancel request
                    </Button>
                    <Button variant="ghost" className="flex-1" onClick={() => setStep('recovery')} disabled={loading}>
                      Back to recovery
                  </Button>
                </div>
              </div>
              )}
            </div>
          </section>

          {/* Step 3: Admin Reset */}
          <section className={`panel overflow-hidden ${step === 'admin' ? 'ring-1 ring-violet-400/30' : ''} animate-slide-up`} style={{ animationDelay: '200ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-violet-400" />
                Admin reset
              </h2>
              <span className="text-[11px] text-slate-400">Method 3 of 3</span>
            </div>
            <div className="px-4 py-4">
              <p className="text-sm text-slate-300 mb-4">Workspace owners can reset another member's 2FA from Team &amp; security. The action is logged.</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link href="/settings" className="btn-primary w-full sm:w-auto">
                  <KeyRound className="h-4 w-4 mr-1.5" />
                  Go to Team &amp; security
                </Link>
                <Button variant="ghost" onClick={() => setStep('recovery')}>
                  Back to recovery
                </Button>
              </div>
            </div>
          </section>

          {/* Why the delay */}
          <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '300ms' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-400" />
                Why the delay
              </h2>
            </div>
            <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
              {[
                { title: 'Why 24 hours?', desc: 'Gives the real owner time to react to a stolen session.' },
                { title: 'Email + in-app alert', desc: 'Both are sent the moment a reset is requested.' },
                { title: 'Old codes die', desc: 'All recovery codes are invalidated after a reset.' },
              ].map((item, i) => (
                <li key={item.title} className="px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group" style={{ animationDelay: `${i * 80}ms` }}>
                  <span className="block text-sm text-slate-200 group-hover:text-white">{item.title}</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5 group-hover:text-slate-300">{item.desc}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 animate-shake-in flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-2.5 text-xs text-emerald-300 animate-slide-down flex items-center gap-2">
            <span className="relative">
              <CheckCircle className="h-3.5 w-3.5 animate-pop-in" />
              <span className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping" />
            </span>
            {step === 'recovery' && 'Recovery code accepted. 2FA disabled.'}
            {step === 'delayed' && !resetPending && 'Reset requested. Takes effect in 24 hours.'}
            {step === 'delayed' && resetPending && 'Reset cancelled.'}
          </div>
        )}
      </main>
    </div>
  );
}