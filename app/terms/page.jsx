import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';

export const metadata = {
  title: 'Terms and Conditions',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <article className="bg-white border border-slate-200 rounded-xl p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          <h1 className="text-2xl font-bold text-slate-900">Terms & Conditions</h1>
          <p>
            By creating an account or booking a consultation on Health Care, you agree to provide
            accurate identity and medical history details and use the platform responsibly.
          </p>
          <h2 className="text-base font-semibold text-slate-900 pt-2">
            1. Emergency Disclaimer
          </h2>
          <p>
            Telemedicine consultations are intended for scheduled clinical advice and follow-up
            care. In case of a medical emergency, contact local emergency services or visit the
            nearest hospital emergency department immediately.
          </p>
          <h2 className="text-base font-semibold text-slate-900 pt-2">
            2. Physician Credential Verification
          </h2>
          <p>
            Physicians registering on Health Care must submit authentic registration numbers and
            academic qualifications for administrative review before accepting public appointments.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
