'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, Suspense } from 'react';
import Link from 'next/link';
import { GlobalNavbar } from '@/components/global-navbar';
import CommandPalette from '@/components/command-palette';

function AppShellContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Tutup mobile menu dan command palette saat pathname berubah
  useEffect(() => {
    // Reset states saat navigasi
    const element = document.querySelector<HTMLElement>('[data-mobile-menu]');
    const cmdElement = document.querySelector<HTMLElement>('[data-command-palette]');
    if (element) {
      // Force close by removing open class or resetting state
      element.style.transform = 'translateX(100%)';
    }
    if (cmdElement) {
      cmdElement.style.transform = 'translateX(100%)';
    }
  }, [pathname]);

  return null;
}

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <div className="relative z-10">
        {/* Global Navbar - sticky top */}
        <GlobalNavbar />

        {/* Children - halaman utama */}
        <main className="pt-16">
          {children}
        </main>

        {/* Command Palette - muncul di dashboard pages */}
        {pathname.startsWith('/dashboard') && (
          <CommandPalette />
        )}
      </div>
    </Suspense>
  );
}