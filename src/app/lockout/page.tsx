'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ShieldAlert, Mail, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Suspense } from 'react';

function LockoutPageContent() {
  const searchParams = useSearchParams();
  const identifier = searchParams.get('email') || '';
  const ip = searchParams.get('ip') || '';

  const [remaining, setRemaining] = useState<number>(0);
  const [locked, setLocked] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      if (!identifier) {
        setLocked(false);
        setLoading(false);
        return;
      }

      try {
        const timerKey = `lockout_${identifier}`;
        const stored = localStorage.getItem(timerKey);
        const now = Date.now();

        if (stored) {
          const lockEnd = parseInt(stored, 10);
          const remaining = Math.ceil((lockEnd - now) / 1000);
          if (remaining > 0) {
            setRemaining(remaining);
            startCountdown(remaining);
          } else {
            localStorage.removeItem(timerKey);
            setLocked(false);
          }
        } else {
          setLocked(false);
        }
      } catch {
        setLocked(false);
      } finally {
        setLoading(false);
      }
    }

    check();
  }, [identifier]);

  function startCountdown(seconds: number) {
    setRemaining(seconds);
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setLocked(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }

  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  const content = (
    <div className="panel relative w-full max-w-md overflow-hidden">
      <div className="relative z-10 p-6 sm:p-8 text-center">
        {loading ? (
          <div>
            <Loader2 className="mx-auto h-10 w-10 text-[#8CB5F8] animate-spin" aria-hidden />
            <h1 className="mt-4 text-xl font-semibold tracking-tight">
              Memeriksa status...
            </h1>
          </div>
        ) : !locked ? (
          <div>
            <Link href="/login" className="btn-primary btn-sheen w-auto">
              Masuk &
            </Link>
          </div>
        ) : (
          <div>
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/25 bg-amber-400/10">
              <ShieldAlert className="h-5 w-5 text-amber-200" aria-hidden />
            </span>
            <h1 className="mt-4 text-xl font-semibold tracking-tight">
              Too many attempts
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Sign-in is paused for this account. Try again in
              <span id="lock-timer" className="font-mono text-slate-200">
                {formatTime(remaining)}
              </span>.
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#05070B]" />}>
      <div className="min-h-screen text-white antialiased">
        <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
          <nav className="nav-pill flex h-12 w-full max-w-md items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
            </Link>
          </nav>
        </header>

        <main className="relative z-10 flex min-h-screen items-center justify-center px-5 pb-16 pt-28">
          {content}
        </main>
      </div>
    </Suspense>
  );
}
export default function LockoutPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-slate-400">Loading...</div>}>
      <LockoutPageContent />
    </Suspense>
  );
}
