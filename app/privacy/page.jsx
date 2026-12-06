import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';

export const metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <article className="bg-white border border-slate-200 rounded-xl p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          <h1 className="text-2xl font-bold text-slate-900">Privacy Policy</h1>
          <p>
            Health Care treats personal and clinical information with strict role-based access
            controls. Medical histories, appointments, and digital prescriptions are restricted to
            the authenticated patient and the attending physician assigned to a verified appointment.
          </p>
          <h2 className="text-base font-semibold text-slate-900 pt-2">
            1. Data Collection & Storage
          </h2>
          <p>
            Account credentials, profiles, appointments, and clinical prescriptions are stored in
            our backend database with server-side session verification. Public image hosting via
            ImgBB is restricted strictly to public profile photos, hospital logos, and banners—never
            medical records or prescriptions.
          </p>
          <h2 className="text-base font-semibold text-slate-900 pt-2">
            2. Telemedicine Sessions
          </h2>
          <p>
            Audio and video consultations use peer-to-peer WebRTC media transport authorized per
            appointment on our signaling server. Only confirmed appointment participants may join a
            consultation room.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
