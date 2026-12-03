import type { Metadata, Viewport } from 'next';
import { VaultBackdrop } from '@/components/vault-backdrop';
import AppShell from '@/components/app-shell';
import CommandPalette from '@/components/command-palette';
import './globals.css';

export const metadata: Metadata = {
  title: 'Zentra Secrets — API Key & Secrets Manager',
  description:
    'Manajemen API Key & Secrets dengan Envelope Encryption AES-256-GCM, Drizzle ORM, dan Better-Auth 2FA.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://zentra-vault.vercel.app'),
  icons: {
    icon: [
      { rel: 'icon', type: 'image/x-icon', url: '/favicon.ico', sizes: '48x48' },
      { rel: 'image/svg+xml', url: '/logo/symbol.svg' },
    ],
    apple: [{ rel: 'apple-touch-icon', url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  openGraph: {
    siteName: 'Zentra Vault',
    images: [
      {
        url: '/icon-512x512.png',
        width: 512,
        height: 512,
        alt: 'Zentra Vault logo',
      },
    ],
  },
  manifest: '/site.webmanifest',
};
export const viewport: Viewport = {
  themeColor: '#05070B',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap"
        />
      </head>
      <body className="min-h-screen text-white antialiased">
        <AppShell>
          {children}
        </AppShell>
        <CommandPalette />
        <script
          dangerouslySetInnerHTML={{
            __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js')); }`,
          }}
        />
      </body>
    </html>
  );
}
