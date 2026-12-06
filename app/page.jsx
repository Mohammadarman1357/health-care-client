'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  FileText,
  HeartPulse,
  Magnifier,
  ShieldCheck,
  Stethoscope,
  Video,
} from '@gravity-ui/icons';
import { apiFetch } from '../lib/api';
import SiteHeader from '../components/layout/SiteHeader';
import SiteFooter from '../components/layout/SiteFooter';
import DoctorCard from '../components/doctors/DoctorCard';
import BookingModal from '../components/booking/BookingModal';
import {
  ErrorState,
  ImageWithFallback,
  LoadingCardsSkeleton,
} from '../components/ui/Primitives';

export default function HomePage() {
  const router = useRouter();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Unified search bar state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedHospital, setSelectedHospital] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState(null);

  const loadHome = () => {
    setLoading(true);
    setError('');
    apiFetch('/content/home')
      .then((res) => setContent(res.data))
      .catch((err) => setError(err.message || 'Unable to load homepage data.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHome();
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedSpecialty) params.set('specialty', selectedSpecialty);
    if (selectedHospital) params.set('hospital', selectedHospital);
    router.push(`/doctors${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const heroBanner = content?.banners?.[0];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="lg:col-span-7 flex flex-col justify-center space-y-6"
              >
                <p className="text-xs font-semibold text-teal-700 tracking-wide">
                  Verified Specialists · Telemedicine & Hospital Chambers
                </p>
                <h1 className="text-[clamp(2.25rem,4vw,3.35rem)] font-bold tracking-tight text-slate-900 leading-[1.12] text-balance">
                  {heroBanner?.title || 'Verified clinical care, on your schedule.'}
                </h1>
                <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
                  {heroBanner?.subtitle ||
                    'Search credential-verified physicians by specialty or hospital, book real-time slots without double booking, join video consultations, and download structured digital prescriptions.'}
                </p>

                {/* Functional Backend Doctor Search Form */}
                <form
                  onSubmit={handleHeroSearch}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
                >
                  <div className="relative sm:col-span-2">
                    <Magnifier className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Doctor name or symptom"
                      aria-label="Search by doctor name"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                  </div>
                  <select
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                    aria-label="Filter by specialty"
                    className="px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  >
                    <option value="">All Specialties</option>
                    {(content?.specialties || []).map((s) => (
                      <option key={s.id} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium whitespace-nowrap transition-colors"
                  >
                    Search Doctors
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 pt-1">
                  <span className="font-mono-tabular text-slate-700 font-medium">
                    {content?.stats?.verifiedDoctors ?? '—'} Verified Physicians
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-slate-700 font-medium">
                    {content?.stats?.partnerHospitals ?? '—'} Partner Hospitals
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-slate-700 font-medium">
                    {content?.stats?.medicalSpecialties ?? '—'} Clinical Specialties
                  </span>
                </div>
              </motion.div>

              <div className="lg:col-span-5">
                <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <ImageWithFallback
                    src="/images/hero_healthcare_consultation_1796538039679.jpg"
                    alt="Physician reviewing digital health records with a patient in a bright modern clinic"
                    fallbackTitle="Health Care Clinical Consultation"
                    variant="telemedicine"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Hospital quick filter strip */}
            {content?.hospitals?.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-slate-500 font-medium">Search by Hospital:</span>
                  {content.hospitals.map((h) => (
                    <Link
                      key={h.id}
                      href={`/doctors?hospital=${h.slug}`}
                      className="text-slate-700 hover:text-teal-700 font-medium underline underline-offset-4 decoration-slate-300"
                    >
                      {h.name}
                    </Link>
                  ))}
                </div>
                <Link
                  href="/register?role=doctor"
                  className="text-xs font-medium text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Are you a licensed physician? Join Health Care</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Popular Medical Specialties */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Popular Medical Specialties
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Browse credential-verified specialists across core clinical departments.
              </p>
            </div>
            <Link
              href="/specialties"
              className="text-sm font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>All specialties</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={loadHome} />
          ) : loading ? (
            <LoadingCardsSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(content?.specialties || []).map((spec) => (
                <Link
                  key={spec.id}
                  href={`/doctors?specialty=${spec.slug}`}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-600 transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <HeartPulse className="w-5 h-5 text-teal-700 mb-3" />
                    <h3 className="text-base font-semibold text-slate-900">{spec.name}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                      {spec.description}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-teal-700 inline-flex items-center gap-1">
                    <span>Find specialists</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Verified Doctors */}
        <section className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                  Featured Verified Doctors
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Every listed physician has completed credential verification and publishes live
                  consultation slots.
                </p>
              </div>
              <Link
                href="/doctors"
                className="text-sm font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>Browse all doctors</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <LoadingCardsSkeleton count={3} />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(content?.featuredDoctors || []).map((doc) => (
                  <DoctorCard
                    key={doc.id}
                    doctor={doc}
                    onBook={(selected) => setBookingDoctor(selected)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* How It Works & Telemedicine */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                  From specialist search to digital prescription
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Designed around real clinical workflows for patients, families, and doctors.
                </p>
              </div>

              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {[
                  {
                    step: '01. Search verified specialists',
                    desc: 'Filter by specialty, hospital affiliation, consultation type, fee, and live open slots.',
                    icon: Stethoscope,
                  },
                  {
                    step: '02. Lock your slot atomically',
                    desc: 'Book for yourself or a registered family member with server-verified double-booking protection.',
                    icon: Calendar,
                  },
                  {
                    step: '03. Consult via WebRTC video or chamber',
                    desc: 'Join an encrypted peer-to-peer consultation room directly in your browser or visit the chamber.',
                    icon: Video,
                  },
                  {
                    step: '04. Receive your PDF prescription',
                    desc: 'Access structured medication schedules, lab recommendations, and follow-up dates anytime.',
                    icon: FileText,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.step} className="py-4 flex items-start gap-4">
                      <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-teal-700" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{item.step}</h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-4">
                <Link
                  href="/how-it-works"
                  className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium whitespace-nowrap"
                >
                  Explore Care Workflow
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-medium whitespace-nowrap"
                >
                  Create Patient Account
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                <ImageWithFallback
                  src="/images/telemedicine_home_care_1796538041884.jpg"
                  alt="Patient speaking with a verified doctor from home via telemedicine video consultation"
                  fallbackTitle="Telemedicine Consultation"
                  variant="telemedicine"
                  className="w-full aspect-[4/3] object-cover"
                />
                <div className="p-5 border-t border-slate-200 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-xs text-slate-600">
                    <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>Authorized appointment-gated video rooms with STUN/TURN support</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Top Hospitals & Clinics */}
        <section className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                  Partner Hospitals & Clinics
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Verified medical centers and outpatient clinics connected to Health Care.
                </p>
              </div>
              <Link
                href="/hospitals"
                className="text-sm font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>View all hospitals</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(content?.hospitals || []).map((hosp) => (
                <Link
                  key={hosp.id}
                  href={`/hospitals/${hosp.slug || hosp.id}`}
                  className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 hover:border-teal-600 transition-colors flex flex-col"
                >
                  <ImageWithFallback
                    src={hosp.coverImageUrl || '/images/hospital_modern_facade_1796538043323.jpg'}
                    alt={hosp.name}
                    fallbackTitle={hosp.name}
                    variant="hospital"
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-2 bg-white">
                    <div>
                      <p className="text-xs text-slate-500">
                        {hosp.type} · {hosp.city}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 mt-1">{hosp.name}</h3>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{hosp.address}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials & FAQs */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
          {content?.testimonials?.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-6">
                Patient Experiences
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {content.testimonials.map((t) => (
                  <blockquote
                    key={t.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                  >
                    <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
                    <footer className="pt-3 border-t border-slate-100">
                      <p className="text-sm font-semibold text-slate-900">{t.patientName}</p>
                      <p className="text-xs text-slate-500">{t.context}</p>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          )}

          {content?.faqs?.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
                <Link
                  href="/faq"
                  className="text-sm font-medium text-teal-700 hover:underline whitespace-nowrap"
                >
                  View all FAQs
                </Link>
              </div>
              <div className="divide-y divide-slate-200">
                {content.faqs.slice(0, 4).map((faq) => (
                  <div key={faq.id} className="py-4">
                    <h3 className="text-sm font-semibold text-slate-900">{faq.question}</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />

      <BookingModal
        doctor={bookingDoctor}
        isOpen={Boolean(bookingDoctor)}
        onClose={() => setBookingDoctor(null)}
      />
    </div>
  );
}
