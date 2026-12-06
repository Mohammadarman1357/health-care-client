import { Manrope, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import Providers from '../components/Providers';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata = {
  title: {
    default: 'Health Care – Verified Doctors, Telemedicine & Appointments',
    template: '%s | Health Care',
  },
  description:
    'Book verified specialist doctors for instant telemedicine video calls, scheduled online visits, or in-person hospital chambers with digital prescriptions.',
  openGraph: {
    title: 'Health Care – Verified Doctors, Telemedicine & Appointments',
    description:
      'Connect with credential-verified physicians across telemedicine and chamber visits, managed in one continuous clinical timeline.',
    type: 'website',
    siteName: 'Health Care',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Health Care – Verified Doctors, Telemedicine & Appointments',
    description:
      'Verified clinical care, video consultations, and digital prescriptions developed by Mohammad Arman.',
  },
};

export default function RootLayout({ children }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MedicalOrganization',
    name: 'Health Care',
    description:
      'Full-stack telemedicine, specialist discovery, appointment booking, and digital prescription platform developed by Mohammad Arman.',
  };

  return (
    <html lang="en" className={`${manrope.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
