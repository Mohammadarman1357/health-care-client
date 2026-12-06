'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MapPin } from '@gravity-ui/icons';
import { apiFetch } from '../../../lib/api';
import SiteHeader from '../../../components/layout/SiteHeader';
import SiteFooter from '../../../components/layout/SiteFooter';
import DoctorCard from '../../../components/doctors/DoctorCard';
import BookingModal from '../../../components/booking/BookingModal';
import {
  ErrorState,
  ImageWithFallback,
  LoadingCardsSkeleton,
} from '../../../components/ui/Primitives';

export default function HospitalDetailPage({ params }) {
  const resolvedParams = use(params);
  const idOrSlug = resolvedParams.id;

  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingDoctor, setBookingDoctor] = useState(null);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/hospitals/${idOrSlug}`)
      .then((res) => {
        setHospital(res.data);
        if (typeof document !== 'undefined' && res.data?.name) {
          document.title = `${res.data.name} | Health Care`;
        }
      })
      .catch((err) => setError(err.message || 'Hospital details unavailable.'))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Link
          href="/hospitals"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Hospitals</span>
        </Link>

        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <LoadingCardsSkeleton count={3} />
        ) : hospital ? (
          <>
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <ImageWithFallback
                  src={hospital.coverImageUrl || '/images/hospital_modern_facade_1796538043323.jpg'}
                  alt={hospital.name}
                  fallbackTitle={hospital.name}
                  variant="hospital"
                  className="w-full h-full min-h-[240px] object-cover"
                />
              </div>
              <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
                <p className="text-xs text-slate-500">
                  {hospital.type} · {hospital.city}
                  {hospital.emergencyAvailable ? ' · 24/7 Emergency' : ''}
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{hospital.name}</h1>
                <p className="text-sm text-slate-600 leading-relaxed">{hospital.description}</p>
                <div className="pt-2 space-y-1.5 text-sm text-slate-700">
                  <p className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>{hospital.address}</span>
                  </p>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    Phone: {hospital.phone} {hospital.email ? `· ${hospital.email}` : ''}
                  </p>
                </div>
                {(hospital.departments || []).length > 0 && (
                  <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <span className="text-slate-400">Departments:</span>{' '}
                    {hospital.departments.join(' · ')}
                  </p>
                )}
              </div>
            </section>

            <section className="space-y-5">
              <h2 className="text-xl font-bold text-slate-900">
                Verified Doctors Practicing Here ({hospital.doctors?.length || 0})
              </h2>
              {(hospital.doctors || []).length === 0 ? (
                <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-6">
                  No verified physicians currently listed for this facility.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {hospital.doctors.map((doc) => (
                    <DoctorCard
                      key={doc.id}
                      doctor={doc}
                      onBook={(selected) => setBookingDoctor(selected)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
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
