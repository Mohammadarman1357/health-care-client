import Link from 'next/link';
import { Calendar, FileText, SealCheck, Video } from '@gravity-ui/icons';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';

export const metadata = {
  title: 'How It Works',
  description: 'Learn how patients, doctors, and clinics coordinate care on Health Care.',
};

export default function HowItWorksPage() {
  const steps = [
    {
      num: '01. Find a Verified Specialist',
      body: 'Search by physician name, medical specialty, hospital affiliation, consultation fee, or available date. Only admin-verified doctors with active credentials appear in public listings.',
      icon: SealCheck,
    },
    {
      num: '02. Select Consultation Mode & Slot',
      body: 'Choose between Instant Telemedicine, Pre-booked Telemedicine, or an In-person Chamber Visit. Pick an open slot checked in real time against the doctor’s schedule and leave calendar.',
      icon: Calendar,
    },
    {
      num: '03. Attend Consultation via WebRTC or Chamber',
      body: 'For telemedicine appointments, enter the appointment-authorized video consultation room directly in your browser with microphone and camera controls.',
      icon: Video,
    },
    {
      num: '04. Receive Digital Prescriptions & Follow-up',
      body: 'Your physician records diagnosis, medications, dosage, lab investigations, and follow-up dates. Download a formatted PDF prescription or print it anytime.',
      icon: FileText,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            How Health Care Works
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            A structured clinical workflow connecting patients, families, verified physicians, and
            partner hospitals without double bookings or fragmented records.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.num}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-teal-700" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">{s.num}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{s.body}</p>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Ready to schedule a visit?</h2>
            <p className="text-sm text-slate-600 mt-1">
              Browse verified physicians or create your patient account in under a minute.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/doctors"
              className="px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium whitespace-nowrap"
            >
              Find Doctors
            </Link>
            <Link
              href="/register"
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-100 text-sm font-medium whitespace-nowrap"
            >
              Register
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
