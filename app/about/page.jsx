import Link from 'next/link';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';

export const metadata = {
  title: 'About Us',
  description: 'About the Health Care telemedicine and specialist booking platform.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">About Health Care</h1>
          <p className="text-base text-slate-700 leading-relaxed">
            Health Care is a unified digital healthcare platform designed to simplify how patients
            discover verified specialists, book telemedicine or in-person chamber visits, manage
            family medical histories, and preserve digital prescriptions.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Credential Verification</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Doctors undergo manual administrative credential review before appearing in public
                booking search results.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Role-Isolated Records</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Patient medical histories and prescriptions are strictly scoped to the patient and
                physicians with an active appointment relationship.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Atomic Slot Protection</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Server-side availability computation and database-level slot locks prevent double
                booking across concurrent patients.
              </p>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-semibold text-slate-900">Developed by Mohammad Arman</p>
            <Link
              href="/contact"
              className="text-sm font-medium text-teal-700 hover:underline"
            >
              Contact our team
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
