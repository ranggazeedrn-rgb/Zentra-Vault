'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Eye,
  EyeOff,
  Copy,
  Check,
  AlertTriangle,
  Loader2,
  Shield,
  KeyRound,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ShareLink } from '@/actions/share';

interface ShareAccessViewProps {
  error?: string;
  data?: {
    link: ShareLink;
    secretValue: string;
    projectName: string;
  };
}

export default function ShareAccessView({ error, data }: ShareAccessViewProps) {
  const [showValue, setShowValue] = useState(false);
  const [copied, setCopied] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  async function handleCopy() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.secretValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      window.alert('Failed to copy.');
    }
  }

  if (error) {
    return (
      <div className="min-h-screen text-white antialiased flex items-center justify-center px-4">
        <div className="panel max-w-md w-full text-center animate-fade-in">
          <AlertTriangle className="h-12 w-12 mx-auto text-rose-400/80" />
          <h1 className="mt-4 text-xl font-semibold">Link unavailable</h1>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
          <Link href="/" className="btn-ghost mt-6 inline-flex gap-1.5">
            <ChevronRight className="h-4 w-4" />
            Go to Zentra Vault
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

  const { link, secretValue, projectName } = data;
  const viewsLeft = link.maxViews - link.viewCount;

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-2xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-2xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
            <Shield className="h-3.5 w-3.5" />
            <span>Secure share link</span>
          </div>
          <p className="mt-2 text-sm text-slate-400">Shared from <span className="font-semibold">{projectName}</span></p>
        </div>

        <section className="panel overflow-hidden animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-400" />
              {link.secret.keyName}
            </h2>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
              link.maxViews === 100 ? 'bg-white/5 text-slate-300' :
              viewsLeft > 0 ? 'bg-emerald-400/15 text-emerald-300' :
              'bg-white/5 text-slate-300'
            }`}>
              {link.maxViews === 100 ? 'Unlimited views' : `${viewsLeft} view${viewsLeft !== 1 ? 's' : ''} left`}
            </span>
          </div>

          <div className="px-4 py-4">
            <div className="grid gap-3 sm:grid-cols-2 text-[11px] text-slate-400">
              <div>
                <span className="block text-slate-500">Environment</span>
                <span className="font-mono text-slate-300">{link.secret.environment}</span>
              </div>
              <div>
                <span className="block text-slate-500">Expires</span>
                <span className="font-mono text-slate-300">
                  {new Date(link.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Created</span>
                <span className="font-mono text-slate-300">
                  {new Date(link.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Views used</span>
                <span className="font-mono text-slate-300">{link.viewCount} / {link.maxViews === 100 ? '∞' : link.maxViews}</span>
              </div>
            </div>

            <div className="mt-6">
              <label className="label">Secret value</label>
              <div className="relative">
                <Input
                  type={showValue ? 'text' : 'password'}
                  readOnly
                  className="field font-mono pr-12"
                  value={showValue ? secretValue : '••••••••••••••••'}
                  aria-label="Secret value"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowValue(!showValue)}
                    aria-label={showValue ? 'Hide value' : 'Reveal value'}
                    className="text-slate-400 hover:text-white"
                  >
                    {showValue ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleCopy}
                    disabled={!showValue}
                    aria-label="Copy value"
                    className="text-slate-400 hover:text-white"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                {showValue ? 'Value revealed. This view counts toward the limit.' : 'Click the eye to reveal the secret value.'}
              </p>
            </div>

            {link.requireSignIn && (
              <div className="mt-4 p-3 rounded-lg bg-[#8CB5F8]/5 border border-[#8CB5F8]/10">
                <p className="flex items-center gap-2 text-sm text-[#8CB5F8]">
                  <Shield className="h-4 w-4" />
                  This link requires sign-in. The recipient's identity will be recorded in the audit log.
                </p>
              </div>
            )}
          </div>
        </section>

        <div className="mt-4 text-center text-[11px] text-slate-400">
          <Link href="/" className="underline hover:text-white">Zentra Vault</Link> · Secure secret sharing
        </div>
      </main>
    </div>
  );
}