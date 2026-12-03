'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Mail,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmailChangeConfirmViewProps {
  error?: string;
  data?: { status: string; message: string };
}

export default function EmailChangeConfirmView({ error, data }: EmailChangeConfirmViewProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  if (error) {
    return (
      <div className="min-h-screen text-white antialiased flex items-center justify-center px-4">
        <div className="panel max-w-md w-full text-center animate-fade-in">
          <AlertTriangle className="h-12 w-12 mx-auto text-rose-400/80" />
          <h1 className="mt-4 text-xl font-semibold">Verification failed</h1>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
          <Link href="/account" className="btn-primary btn-sheen mt-6 inline-flex gap-1.5">
            <Mail className="h-4 w-4" />
            Back to account
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen text-white antialiased flex items-center justify-center px-4">
        <div className="panel max-w-md w-full text-center animate-fade-in">
          <Loader2 className="h-12 w-12 mx-auto animate-spin text-[#8CB5F8]" />
          <p className="mt-4 text-sm text-slate-400">Verifying link…</p>
        </div>
      </div>
    );
  }

  const isComplete = data.status === 'completed';

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="text-center">
          {isComplete ? (
            <CheckCircle className="h-16 w-16 mx-auto text-emerald-400" />
          ) : (
            <Mail className="h-16 w-16 mx-auto text-[#8CB5F8]" />
          )}
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            {isComplete ? 'Email changed successfully' : 'Email confirmed'}
          </h1>
          <p className="mt-2 max-w-md mx-auto text-sm text-slate-400">{data.message}</p>
        </div>

        <div className="mt-6">
          <section className="panel overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold">Status</h2>
            </div>
            <div className="px-4 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    data.status === 'old_confirmed' || isComplete ? 'bg-emerald-400/10' : 'bg-white/5'
                  }`}>
                    {data.status === 'old_confirmed' || isComplete ? (
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                  <span className="text-sm text-slate-200">Confirm from old email</span>
                </div>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  data.status === 'old_confirmed' || isComplete ? 'bg-emerald-400/10 text-emerald-200' : 'bg-amber-400/10 text-amber-200'
                }`}>
                  {data.status === 'old_confirmed' || isComplete ? 'Confirmed' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    isComplete ? 'bg-emerald-400/10' : 'bg-white/5'
                  }`}>
                    {isComplete ? (
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                  <span className="text-sm text-slate-200">Confirm from new email</span>
                </div>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  isComplete ? 'bg-emerald-400/10 text-emerald-200' : 'bg-amber-400/10 text-amber-200'
                }`}>
                  {isComplete ? 'Confirmed' : 'Pending'}
                </span>
              </div>
            </div>
          </section>

          <section className="panel overflow-hidden mt-4 animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold">What happens next</h2>
            </div>
            <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
              {isComplete ? (
                <>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Sign in with new email</span>Use your new email address for future logins.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Sessions preserved</span>Existing devices stay signed in.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Security alerts updated</span>Future alerts go to the new address.</li>
                </>
              ) : (
                <>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Check the other inbox</span>The other confirmation link is still valid.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Both must confirm</span>Change applies only after both links are clicked.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Links expire in 60 minutes</span>Request a new one from account settings if needed.</li>
                </>
              )}
            </ul>
          </section>
        </div>

        <div className="mt-6 text-center">
          <Link href="/account" className="btn-primary btn-sheen inline-flex gap-1.5">
            {isComplete ? 'Go to account' : 'Back to account'}
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </main>
    </div>
  );
}