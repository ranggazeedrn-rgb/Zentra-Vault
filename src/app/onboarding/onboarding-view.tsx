'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Check,
  Circle,
  Terminal,
  Braces,
  Workflow,
  KeyRound,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  href?: string;
  actionLabel?: string;
}

interface OnboardingViewProps {
  steps: OnboardingStep[];
}

export default function OnboardingView({ steps: initialSteps }: OnboardingViewProps) {
  const [steps, setSteps] = useState(initialSteps);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setSteps(initialSteps);
  }, [initialSteps]);

  const completedCount = steps.filter((s) => s.completed).length;
  const percent = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> vault-web
            </Link>
            <Link href="/account" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10" aria-label="Account">
              AR
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Getting started</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Set up in four steps</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">The fastest path from empty vault to secrets in your local environment.</p>
          </div>
        </div>

        <section className="panel overflow-hidden animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold">Checklist</h2>
            <span className="rounded bg-[#8CB5F8]/15 text-[#8CB5F8] px-1.5 py-0.5 text-[10px] font-medium">{percent}%</span>
          </div>
          <div className="px-4 py-4">
            <div className="flex items-center justify-between gap-3 text-[11px] text-slate-400">
              <span>{completedCount} of {steps.length} done</span>
              <span className="font-mono text-slate-300">{percent}%</span>
            </div>
            <div className="meter mt-2">
              <div className="meter-fill" style={{ width: `${percent}%` }}></div>
            </div>
          </div>
          <ul className="divide-y divide-white/[0.06] border-t border-white/[0.07]">
            {steps.map((step, index) => (
              <li key={step.id} className="flex items-start gap-3 px-4 py-3">
                {step.completed ? (
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-300/80" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-500" />
                )}
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm ${step.completed ? 'text-slate-400 line-through' : 'text-slate-200'}`}>
                    {step.title}
                  </span>
                  <span className="block text-[11px] text-slate-400">{step.description}</span>
                </span>
                {step.href && step.actionLabel && (
                  <Link href={step.href} className="btn-ghost px-3 py-1.5 text-xs">
                    {step.actionLabel}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link href="/tokens" className="panel block px-4 py-4 transition hover:bg-white/[0.03]">
            <Terminal className="h-4 w-4 text-[#8CB5F8]" />
            <span className="mt-2 block text-sm text-slate-200">CLI reference</span>
            <span className="mt-0.5 block text-[11px] text-slate-400">pull, run, rotate</span>
          </Link>
          <Link href="/tokens" className="panel block px-4 py-4 transition hover:bg-white/[0.03]">
            <Braces className="h-4 w-4 text-[#8CB5F8]" />
            <span className="mt-2 block text-sm text-slate-200">REST API</span>
            <span className="mt-0.5 block text-[11px] text-slate-400">tokens and endpoints</span>
          </Link>
          <Link href="/tokens" className="panel block px-4 py-4 transition hover:bg-white/[0.03]">
            <Workflow className="h-4 w-4 text-[#8CB5F8]" />
            <span className="mt-2 block text-sm text-slate-200">CI examples</span>
            <span className="mt-0.5 block text-[11px] text-slate-400">GitHub, Vercel, Railway</span>
          </Link>
        </div>
      </main>
    </div>
  );
}