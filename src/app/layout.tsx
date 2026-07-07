import type { Metadata } from 'next';
import './../styles/globals.css';
import { AuthProvider } from '@/lib/hooks/use-auth';
import { LanguageProvider } from '@/lib/hooks/use-language';

export const metadata: Metadata = {
  title: 'RestaurantHub',
  description: 'Multi-tenant restaurant management platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background text-on-background font-sans">
        <LanguageProvider>
          <AuthProvider>{children}</AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
