import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PwaRegister } from '@/components/Pwa';

export const metadata: Metadata = {
  title: 'ChickenOS — Chicken Shop Management',
  description: 'Multi-tenant SaaS for chicken shops: POS, inventory, CRM, subscriptions. Built by Noamaan Shaikh.',
  applicationName: 'ChickenOS',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'ChickenOS' },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ea580c' },
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}<PwaRegister /></body>
    </html>
  );
}
