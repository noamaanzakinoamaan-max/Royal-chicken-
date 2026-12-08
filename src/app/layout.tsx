import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ChickenOS — Chicken Shop Management',
  description: 'Multi-tenant SaaS for chicken shops: POS, inventory, CRM, subscriptions. Built by Noamaan Shaikh.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
