'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Download,
  Copy,
  RefreshCw,
  Check,
  CheckCircle,
  LifeBuoy,
  ChevronLeft,
  Shield,
  Key,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RecoveryCodesViewProps {
  initialCodes: string[];
  usedCount: number;
  totalCount: number;
  onRegenerate: () => Promise<{ success: boolean; error?: string; data?: { codes: string[] } }>;
}

export default function RecoveryCodesView({
  initialCodes,
  usedCount,
  totalCount,
  onRegenerate,
}: RecoveryCodesViewProps) {
  const [codes, setCodes] = useState<string[]>(initialCodes);
  const [regenerating, setRegenerating] = useState(false);
  const [regenerated, setRegenerated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const codeRefs = useRef<Map<string, HTMLSpanElement>>(new Map());

  useEffect(() => setMounted(true), []);

  async function handleRegenerate() {
    if (!window.confirm('Regenerating will invalidate ALL current recovery codes. You will not be able to use the old codes. Continue?')) {
      return;
    }

    setRegenerating(true);
    setError(null);
    try {
      const res = await onRegenerate();
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.data?.codes) {
        setCodes(res.data.codes);
        setRevealed(new Set());
        setRegenerated(true);
        setSuccess(true);
        setTimeout(() => {
          setRegenerated(false);
          setSuccess(false);
        }, 3000);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal regenerasi recovery codes.');
    } finally {
      setRegenerating(false);
    }
  }

  async function handleCopyAll() {
    const text = codes.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleDownload() {
    const text = codes.join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zentra-recovery-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function toggleReveal(code: string) {
    setRevealed(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  function CodeCard({ code, index }: { code: string; index: number }) {
    const [visible, setVisible] = useState(false);
    const ref = useRef<HTMLSpanElement>(null);
    const isRevealed = revealed.has(code);

    useEffect(() => {
      const timer = setTimeout(() => setVisible(true), index * 60);
      return () => clearTimeout(timer);
    }, [index]);

    return (
      <span
        ref={el => { if (el) codeRefs.current.set(code, el); }}
        className={`relative inline-flex items-center justify-center rounded-lg bg-white/[0.04] px-3 py-2.5 text-center font-mono text-xs text-slate-200 select-all cursor-pointer transition-all duration-300 ease-out ${
          visible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-2'
        } hover:bg-white/[0.08] hover:shadow-lg hover:shadow-[#8CB5F8]/10 active:scale-[0.98]`}
        style={{ 
          willChange: 'opacity, transform',
          minWidth: '72px',
          animationDelay: `${index * 60}ms`
        }}
      >
        <span className="relative z-10 transition-all duration-200">
          {revealed.has(code) ? (
            <span className="font-mono text-slate-200 tracking-wider">{code}</span>
          ) : (
            <span className="font-mono text-slate-500 tracking-widest letter-spacing-[0.4em]">••••••••</span>
          )}
        </span>
        
        <button
          type="button"
          className={`absolute bottom-1 right-1 p-1 rounded transition-all duration-200 opacity-0 group-hover:opacity-100 ${isRevealed ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}`}
          onClick={() => toggleReveal(code)}
          aria-label={revealed.has(code) ? 'Hide code' : 'Reveal code'}
        >
          {revealed.has(code) ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
        </button>

        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg pointer-events-none" />
      </span>
    );
  }

  if (!mounted) {
    return (
      <div className="min-h-screen text-white antialiased">
        <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4 animate-slide-down">
          <nav className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
            </Link>
            <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
              Account
            </Link>
          </nav>
        </header>
        <main className="relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6">
          <div className="panel animate-fade-in">
            <div className="p-8 text-center">
              <div className="mx-auto h-12 w-12 rounded-full border border-[#8CB5F8]/30 bg-[#8CB5F8]/10 flex items-center justify-center animate-spin-slow">
                <LifeBuoy className="h-6 w-6 text-[#8CB5F8]" />
              </div>
              <p className="mt-4 text-sm text-slate-400">Memuat recovery codes...</p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const unusedCount = codes.length;

  return (
    <div className="min-h-screen text-white antialiased animate-fade-in-up">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4 animate-slide-down">
        <nav className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <Link href="/account" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
            Account
          </Link>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-stagger-in">
          <div className="animate-fade-in-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Account / Recovery</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Recovery codes</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Ten single-use codes. Each one signs you in when your authenticator is gone.</p>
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
            <span>Store these offline. Anyone with a code can pass your second factor.</span>
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] animate-stagger-in">
          <div className="min-w-0">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Key className="h-4 w-4 text-[#8CB5F8]" />
                  Your codes
                </h2>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  {codes.length} active
                </span>
              </div>
              <div className="px-4 py-4">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="list" aria-label="Recovery codes">
                  {codes.map((code, index) => (
                    <CodeCard key={code} code={code} index={index} />
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 animate-fade-in" style={{ animationDelay: `${codes.length * 60 + 100}ms` }}>
                  <button
                    type="button"
                    className="group btn-ghost px-3 py-1.5 text-xs rounded-lg transition-all duration-200 hover:bg-emerald-500/10 hover:text-emerald-400 hover:border-emerald-500/20"
                    onClick={handleDownload}
                  >
                    <Download className="h-3.5 w-3.5 mr-1.5 transition-transform group-hover:-translate-y-0.5" />
                    Download .txt
                  </button>
                  <button
                    type="button"
                    className={`group btn-ghost px-3 py-1.5 text-xs rounded-lg transition-all duration-200 ${copied ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'hover:bg-slate-700/50'}`}
                    onClick={async () => {
                      await navigator.clipboard.writeText(codes.join('\n'));
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 mr-1.5 animate-pop-in" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 mr-1.5 transition-transform group-hover:scale-110" />
                        Copy all
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="group btn-ghost px-3 py-1.5 text-xs rounded-lg transition-all duration-200 hover:bg-violet-500/10 hover:text-violet-400 hover:border-violet-500/20"
                    onClick={handleRegenerate}
                    disabled={regenerating}
                  >
                    {regenerating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        Regenerating...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 mr-1.5 transition-transform group-hover:rotate-180" />
                        Regenerate
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-3 text-[11px] text-slate-400 flex items-center gap-1.5 animate-fade-in" style={{ animationDelay: `${codes.length * 60 + 200}ms` }}>
                  <Shield className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-mono text-slate-300">{codes.length}</span> of {totalCount} codes unused.
                </p>
              </div>
            </section>
          </div>

          <div className="grid content-start gap-4 animate-stagger-in">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Shield className="h-4 w-4 text-emerald-400" />
                  How they work
                </h2>
              </div>
              <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
                {[
                  { title: 'One code, one sign-in', desc: 'A used code is burned immediately.' },
                  { title: 'Regenerate invalidates the rest', desc: 'All ten old codes stop working.' },
                  { title: 'Stored hashed', desc: 'The server cannot show these codes again.' },
                  { title: 'Regeneration is logged', desc: 'You get an email and an audit entry.' },
                ].map((item, i) => (
                  <li key={item.title} className="px-4 py-3 transition-all duration-300 hover:bg-white/[0.02] rounded-lg -mx-4 px-4 group" style={{ animationDelay: `${i * 80}ms` }}>
                    <span className="block text-sm text-slate-200 group-hover:text-white">{item.title}</span>
                    <span className="block text-[11px] text-slate-400 mt-0.5 group-hover:text-slate-300">{item.desc}</span>
                  </li>
                ))}
              </ul>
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
            Recovery codes regenerated successfully.
          </div>
        )}
      </main>
    </div>
  );
}