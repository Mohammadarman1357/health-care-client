import Link from 'next/link';
import SiteHeader from '../components/layout/SiteHeader';
import SiteFooter from '../components/layout/SiteFooter';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-4">
          <p className="text-xs font-mono-tabular font-semibold text-teal-700">404</p>
          <h1 className="text-2xl font-bold text-slate-900">Page Not Found</h1>
          <p className="text-sm text-slate-600">
            The clinical page or specialist profile you requested could not be found.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/"
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium"
            >
              Return Home
            </Link>
            <Link
              href="/doctors"
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium"
            >
              Find Doctors
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
