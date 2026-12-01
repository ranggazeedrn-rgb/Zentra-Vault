import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Zentra Secrets — API Key & Secrets Manager',
  description:
    'Manajemen API Key & Secrets dengan Envelope Encryption AES-256-GCM, Drizzle ORM, dan Better-Auth 2FA.',
  metadataBase: new URL('http://localhost:3000'),
  icons: {
    icon: [
      { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: '48x48' },
      { rel: 'icon', type: 'image/png', href: '/favicon-16x16.png', sizes: '16x16' },
      { rel: 'icon', type: 'image/png', href: '/favicon-32x32.png', sizes: '32x32' },
      { rel: 'icon', type: 'image/png', href: '/favicon-48x48.png', sizes: '48x48' },
      { rel: 'icon', type: 'image/svg+xml', href: '/logo/symbol.svg' },
    ],
    apple: [{ rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' }],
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
  themeColor: '#05070B',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body className="min-h-screen bg-[#05070B] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
