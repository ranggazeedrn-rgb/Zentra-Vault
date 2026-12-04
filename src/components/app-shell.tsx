'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { GlobalNavbar } from '@/components/global-navbar';
import CommandPalette from '@/components/command-palette';

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // Tutup mobile menu dan command palette saat pathname berubah
  useEffect(() => {
    const element = document.querySelector<HTMLElement>('[data-mobile-menu]');
    const cmdElement = document.querySelector<HTMLElement>('[data-command-palette]');
    if (element) {
      element.style.transform = 'translateX(100%)';
    }
    if (cmdElement) {
      cmdElement.style.transform = 'translateX(100%)';
    }
  }, [pathname]);

  return (
    <div className="relative z-10">
      {/* Global Navbar - sticky top */}
      <GlobalNavbar />

      {/* Children - halaman utama */}
      <main className="pt-16">
        {children}
      </main>

      {/* Command Palette - muncul di dashboard pages */}
      {pathname?.startsWith('/dashboard') && (
        <CommandPalette />
      )}
    </div>
  );
}
