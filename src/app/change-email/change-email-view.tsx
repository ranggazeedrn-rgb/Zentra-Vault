'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  X,
  Mail,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestEmailChange, getPendingEmailChange } from '@/actions/email-change';

interface ChangeEmailViewProps {
  currentEmail: string;
}

export default function ChangeEmailView({ currentEmail }: ChangeEmailViewProps) {
  const [newEmail, setNewEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingChange, setPendingChange] = useState<{
    oldEmail: string;
    newEmail: string;
    expiresAt: Date;
  } | null>(null);
  const [visible, setVisible] = useState(false);

  // Check for pending email change on mount
  useEffect(() => {
    const checkPending = async () => {
      try {
        const res = await getPendingEmailChange('');
        if (res.success && res.data) {
          setPendingChange({
            oldEmail: res.data.oldEmail,
            newEmail: res.data.newEmail,
            expiresAt: new Date(res.data.expiresAt),
          });
        }
      } catch (err) {
        console.error('Failed to check pending email change:', err);
      }
    };
    checkPending();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await requestEmailChange({
        newEmail,
        confirmEmail,
        password,
      });
      if (res.error) {
        setError(res.error);
      } else {
        setSubmitted(true);
        setNewEmail('');
        setConfirmEmail('');
        setPassword('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request email change.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel() {
    if (!window.confirm('Cancel the pending email change request?')) return;
    // TODO: Implement cancel action
    setPendingChange(null);
  }

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-3xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> Account
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Email</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Change email</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">We verify both inboxes before the switch happens.</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
            {error}
          </div>
        )}

        {pendingChange && !submitted && (
          <div className="mt-4">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Pending request</h2>
                <span className="rounded bg-amber-400/10 text-amber-200 px-1.5 py-0.5 text-[10px] font-medium">waiting</span>
              </div>
              <div className="px-4 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-slate-200">{pendingChange.oldEmail}</span>
                  <span className="rounded bg-emerald-400/10 text-emerald-200 px-1.5 py-0.5 text-[10px] font-medium">verified</span>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">Current email (confirmed)</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-slate-300">{pendingChange.newEmail}</span>
                  <span className="rounded bg-amber-400/10 text-amber-200 px-1.5 py-0.5 text-[10px] font-medium">pending</span>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">New email awaiting confirmation</p>
                <div className="mt-4 flex items-center gap-3 text-[11px] text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Expires in <span id="countdown" className="font-mono"></span></span>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2">
                  <Link href="/account" className="btn-ghost">Cancel</Link>
                  <Button variant="ghost" onClick={handleCancel} className="text-rose-400 hover:text-rose-300">
                    <X className="h-4 w-4" />
                    Cancel request
                  </Button>
                </div>
              </div>
            </section>
          </div>
        )}

        {!pendingChange || submitted ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Current email</h2>
                </div>
                <div className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm text-slate-200">{currentEmail}</span>
                    <span className="rounded bg-emerald-400/10 text-emerald-200 px-1.5 py-0.5 text-[10px] font-medium">verified</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">Used for sign-in, security alerts and recovery.</p>
                </div>
              </section>

              <section className="panel overflow-hidden mt-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">New email</h2>
                </div>
                <form onSubmit={handleSubmit} className="px-4 py-4">
                  <div className="grid gap-3">
                    <div>
                      <label htmlFor="new-email" className="label">New email</label>
                      <Input
                        id="new-email"
                        type="email"
                        className="field"
                        placeholder="you@company.com"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        required
                        disabled={submitting}
                        autoComplete="email"
                      />
                    </div>
                    <div>
                      <label htmlFor="confirm-email" className="label">Confirm new email</label>
                      <Input
                        id="confirm-email"
                        type="email"
                        className="field"
                        placeholder="you@company.com"
                        value={confirmEmail}
                        onChange={(e) => setConfirmEmail(e.target.value)}
                        required
                        disabled={submitting}
                        autoComplete="email"
                      />
                    </div>
                    <div>
                      <label htmlFor="email-password" className="label">Current password</label>
                      <Input
                        id="email-password"
                        type="password"
                        className="field"
                        placeholder="Account password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={submitting}
                        autoComplete="current-password"
                      />
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                    <Link href="/account" className="btn-ghost">Cancel</Link>
                    <Button type="submit" disabled={submitting} className="btn-primary btn-sheen">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send verification'}
                    </Button>
                  </div>
                </form>
              </section>
            </div>

            <aside className="space-y-4">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">What happens next</h2>
                </div>
                <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">1. Confirm from the old address</span>Proves you still control the current account.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">2. Confirm from the new address</span>Proves the new inbox is yours.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">3. Sessions stay signed in</span>Existing devices are not logged out.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">4. Both links expire in 60 minutes</span>A new request replaces the old one.</li>
                </ul>
              </section>

              {submitted && (
                <section id="email-pending" className="banner banner-ok mt-4 animate-slide-up">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                    <span className="text-sm text-emerald-300">
                      Verification sent to both inboxes. The change applies once both links are confirmed.
                    </span>
                  </div>
                </section>
              )}
            </aside>
          </div>
        ) : null}
      </main>

      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              const countdown = document.getElementById('countdown');
              if (!countdown) return;
              const expiresAt = ${pendingChange ? pendingChange.expiresAt.getTime() : 0};
              function update() {
                const now = Date.now();
                const diff = Math.max(0, expiresAt - now);
                const mins = Math.floor(diff / 60000);
                const secs = Math.floor((diff % 60000) / 1000);
                countdown.textContent = mins + 'm ' + secs + 's';
                if (diff > 0) requestAnimationFrame(update);
              }
              update();
            })();
          `,
        }}
      />
    </div>
  );
}