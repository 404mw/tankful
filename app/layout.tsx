import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const display = localFont({ src: './fonts/anybody.woff2', variable: '--font-display', weight: '100 900', declarations: [{ prop: 'font-stretch', value: '50% 150%' }] });
const body = localFont({ src: './fonts/readex.woff2', variable: '--font-body', weight: '160 700' });
const urdu = localFont({
  src: [{ path: './fonts/nastaliq-400.woff2', weight: '400' }, { path: './fonts/nastaliq-700.woff2', weight: '700' }],
  variable: '--font-urdu', preload: false, adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: 'Tankful',
  description: 'Works out how much chlorine a home water tank needs, from the bleach or tablets a family already has. In English and Urdu.',
  applicationName: 'Tankful',
  appleWebApp: { capable: true, title: 'Tankful', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: '#7fd2ff', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${urdu.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
