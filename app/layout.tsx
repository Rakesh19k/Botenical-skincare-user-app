import type { Metadata } from 'next';
import { Cormorant, Lato, Spline_Sans_Mono } from 'next/font/google';
import './globals.css';
import { ReduxProvider } from '@/components/redux-provider';
import { GlobalOverlays } from '@/components/global-overlays';

const cormorant = Cormorant({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const lato = Lato({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-lato',
  display: 'swap',
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-spline-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'VERDÉA — Botanical Skincare Storefront',
  description:
    'Thoughtfully formulated botanical actives for daily barrier repair, calm hydration, and lasting clarity—crafted without synthetic fragrance.',
  icons: {
    icon: '/images/brand_logo.jpg',
    apple: '/images/brand_logo.jpg',
  },
  openGraph: {
    title: 'VERDÉA — Botanical Skincare Storefront',
    description:
      'Thoughtfully formulated botanical actives for daily barrier repair, calm hydration, and lasting clarity—crafted without synthetic fragrance.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VERDÉA — Botanical Skincare Storefront',
    description:
      'Thoughtfully formulated botanical actives for daily barrier repair, calm hydration, and lasting clarity—crafted without synthetic fragrance.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${lato.variable} ${splineSansMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-light-surface text-light-on-surface font-body antialiased selection:bg-light-secondary-container selection:text-light-on-secondary-container"
      >
        <ReduxProvider>
          {children}
          <GlobalOverlays />
        </ReduxProvider>
      </body>
    </html>
  );
}
