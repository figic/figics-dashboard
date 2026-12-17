import type { Metadata } from 'next';
import { Darker_Grotesque, Figtree } from 'next/font/google';
import { Suspense } from 'react';
import { Providers } from '@/components/providers';
import './globals.css';

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' });
const display = Darker_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-grotesque',
});

export const metadata: Metadata = {
  title: 'Figics OS',
  description: 'CRM and CMS for Figics workspaces.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${display.variable} h-full`}>
      <body className="min-h-full bg-canvas font-sans text-ink antialiased">
        <Providers>
          <Suspense
            fallback={
              <div className="grid min-h-screen place-items-center text-sm text-muted">Loading Figics</div>
            }
          >
            {children}
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
