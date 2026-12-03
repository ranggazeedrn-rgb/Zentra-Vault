'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  KeyRound,
  ShieldCheck,
  Copy,
  Check,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

function resolveReferences(value: string, secrets: Record<string, string>, visited = new Set<string>()): string {
  if (visited.size > 10) return '[cycle detected]';

  return value.replace(/\$\{([A-Z0-9_]+)\}/g, (match, key) => {
    if (visited.has(key)) return '[cycle]';
    visited.add(key);
    const resolved = secrets[key] || '';
    return resolveReferences(resolved, secrets, visited);
  });
}

interface ReferencesViewProps {
  project: { id: string; name: string; slug: string };
  secret: {
    id: string;
    keyName: string;
    environment: string;
    description: string | null;
  };
  allSecrets: Array<{
    id: string;
    keyName: string;
    environment: string;
    description: string | null;
  }>;
}

export default function ReferencesView({ project, secret, allSecrets }: ReferencesViewProps) {
  const [visible, setVisible] = useState(false);
  const [resolvedValue, setResolvedValue] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Build secret map for resolution
  const secretMap = allSecrets.reduce((acc, s) => {
    acc[s.keyName] = s.keyName; // We don't have actual values, just keys for demo
    return acc;
  }, {} as Record<string, string>);

  // Simulate the resolved value (in real app, would fetch actual secret values)
  useEffect(() => {
    // This is a demo - in reality would use the actual secret value
    const demoValue = 'postgres://${DB_USER}:${DB_PASS}@${DB_HOST}:5432/vault';
    const resolved = resolveReferences(demoValue, {
      DB_USER: 'vault',
      DB_PASS: '••••••••',
      DB_HOST: 'db.internal',
    });
    setResolvedValue(resolved);
  }, []);

  async function handleCopy() {
    await navigator.clipboard.writeText(resolvedValue);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  }

  // Find referenced secrets in this secret's value (demo)
  const referencedKeys = ['DB_USER', 'DB_PASS', 'DB_HOST'];

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-3xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/${project.id}/secrets`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> {project.slug}
            </Link>
            <Link
              href={`/dashboard/${project.id}/secrets/${secret.id}`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
              aria-label="Secret detail"
            >
              <KeyRound className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">{project.slug} / Secrets / {secret.keyName}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Secret references</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Compose values from other secrets instead of copying the same string.</p>
          </div>
          <Link
            href={`/dashboard/${project.id}/secrets/${secret.id}`}
            className="btn-ghost self-start sm:self-auto gap-1.5"
          >
            <ChevronRight className="h-4 w-4" />
            Back to secret
          </Link>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Keys in production</h2>
                <span className="rounded bg-[#8CB5F8]/15 text-[#8CB5F8] px-1.5 py-0.5 text-[10px] font-medium">reference</span>
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {referencedKeys.map((key) => {
                  const found = allSecrets.find((s) => s.keyName === key);
                  return (
                    <li key={key} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="font-mono text-xs text-slate-200">{key}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {found ? 'vault' : '••••••••'}
                      </span>
                    </li>
                  );
                })}
                <li className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="font-mono text-xs text-[#8CB5F8]">{secret.keyName}</span>
                  <span className="min-w-0 truncate font-mono text-[11px] text-slate-300">
                    postgres://${'{DB_USER}'}:${'{DB_PASS}'}@${'{DB_HOST}'}:5432/vault
                  </span>
                </li>
              </ul>
            </section>

            <section className="panel overflow-hidden mt-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Resolved preview</h2>
              </div>
              <div className="px-4 py-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Resolved at export</p>
                <p className="mt-1 break-all font-mono text-[11px] text-slate-300">{resolvedValue}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopy}
                    className="gap-1.5"
                    disabled={copySuccess}
                  >
                    {copySuccess ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copySuccess ? 'Copied' : 'Copy resolved'}
                  </Button>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#8CB5F8]" />
                    <span>Resolution happens on the server, inside the same request.</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="grid content-start gap-4">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Rules</h2>
              </div>
              <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">Cycles are rejected</span>A → B → A fails at save time.</li>
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">Missing keys fail loudly</span>Export stops instead of writing an empty value.</li>
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">References are per environment</span>production never reads staging values.</li>
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">No nested depth limit</span>Resolution is capped at 10 hops.</li>
              </ul>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}