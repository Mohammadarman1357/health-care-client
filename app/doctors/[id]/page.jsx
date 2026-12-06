'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  SealCheck,
  StarFill,
} from '@gravity-ui/icons';
import { Button } from '@heroui/react';
import { apiFetch } from '../../../lib/api';
import SiteHeader from '../../../components/layout/SiteHeader';
import SiteFooter from '../../../components/layout/SiteFooter';
import BookingModal from '../../../components/booking/BookingModal';
import {
  ErrorState,
  ImageWithFallback,
  LoadingCardsSkeleton,
} from '../../../components/ui/Primitives';

export default function DoctorDetailPage({ params }) {
  const resolvedParams = use(params);
  const idOrSlug = resolvedParams.id;

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [slotsReason, setSlotsReason] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    apiFetch(`/doctors/${idOrSlug}`)
      .then((res) => {
        setDoctor(res.data);
        if (typeof document !== 'undefined' && res.data?.name) {
          document.title = `${res.data.name} – ${res.data.title} | Health Care`;
        }
      })
      .catch((err) => setError(err.message || 'Doctor profile could not be loaded.'))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  useEffect(() => {
    if (!doctor?.id) return;
    apiFetch(`/availability/${doctor.id}/slots?date=${selectedDate}`)
      .then((res) => {
        setSlots(res.data?.slots || []);
        setSlotsReason(res.data?.reason || '');
      })
      .catch(() => {
        setSlots([]);
        setSlotsReason('Unable to load slots for selected date.');
      });
  }, [doctor?.id, selectedDate]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <Link
          href="/doctors"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Find Doctors</span>
        </Link>

        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <LoadingCardsSkeleton count={2} />
        ) : doctor ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Main Profile */}
            <div className="lg:col-span-8 space-y-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row gap-6">
                <ImageWithFallback
                  src={doctor.profilePhoto}
                  alt={doctor.name}
                  fallbackTitle={doctor.name}
                  className="w-28 h-28 rounded-xl object-cover shrink-0 border border-slate-200"
                />
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold text-slate-900">{doctor.name}</h1>
                    <SealCheck className="w-5 h-5 text-teal-700" title="Verified Doctor" />
                  </div>
                  <p className="text-base text-slate-700 font-medium">{doctor.title}</p>
                  <p className="text-sm text-slate-600">
                    {(doctor.qualifications || []).join(' · ')}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-2">
                    <span>
                      {(doctor.specialties || []).map((s) => s.name).join(', ') || 'General Medicine'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{doctor.experienceYears} years experience</span>
                    {doctor.registrationNumber && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">Reg: {doctor.registrationNumber}</span>
                      </>
                    )}
                    {doctor.reviewCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-slate-800 font-semibold font-mono-tabular">
                          <StarFill className="w-3.5 h-3.5 text-amber-500" />
                          {doctor.ratingAverage} ({doctor.reviewCount} reviews)
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h2 className="text-lg font-semibold text-slate-900">Clinical Biography</h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {doctor.bio || 'Verified medical specialist practicing on Health Care.'}
                </p>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Hospital Affiliations & Chamber
                </h2>
                {doctor.chamberAddress && (
                  <div className="flex items-start gap-2.5 text-sm text-slate-700">
                    <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
                    <div>
                      <p className="font-medium">{doctor.chamberAddress}</p>
                      {doctor.chamberScheduleNote && (
                        <p className="text-xs text-slate-500 mt-0.5">{doctor.chamberScheduleNote}</p>
                      )}
                    </div>
                  </div>
                )}
                {(doctor.hospitals || []).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {doctor.hospitals.map((h) => (
                      <Link
                        key={h.id}
                        href={`/hospitals/${h.slug || h.id}`}
                        className="border border-slate-200 rounded-lg p-3.5 hover:border-teal-600 transition-colors"
                      >
                        <p className="text-sm font-semibold text-slate-900">{h.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {h.city} · {h.address}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Patient Reviews ({doctor.reviews?.length || 0})
                </h2>
                {(doctor.reviews || []).length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No patient reviews yet. Reviews appear after completed appointments.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {doctor.reviews.map((rev) => (
                      <div key={rev.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-sm font-semibold text-slate-900">
                            {rev.patientName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold text-slate-700">
                            <StarFill className="w-3.5 h-3.5 text-amber-500" />
                            {rev.rating}/5
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{rev.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Right Sticky Booking Summary */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Consultation Fees</h2>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-600">Standard / Chamber</span>
                    <span className="font-bold font-mono-tabular text-slate-900">
                      BDT {doctor.consultationFee}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-600">Instant Telemedicine</span>
                    <span className="font-bold font-mono-tabular text-slate-900">
                      BDT {doctor.instantConsultationFee ?? doctor.consultationFee}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="preview-date"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Check Available Slots
                </label>
                <input
                  id="preview-date"
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
                <div className="mt-3">
                  {slots.length === 0 ? (
                    <p className="text-xs text-slate-500">{slotsReason || 'No slots available.'}</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
                      {slots.slice(0, 12).map((s) => (
                        <span
                          key={s.time}
                          className={`text-center py-1.5 rounded text-xs font-mono-tabular border ${
                            s.isAvailable
                              ? 'border-teal-200 bg-teal-50 text-teal-800'
                              : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                          }`}
                        >
                          {s.time}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <Button
                onPress={() => setBookingOpen(true)}
                className="w-full bg-teal-700 hover:bg-teal-800 text-white rounded-lg py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Appointment</span>
              </Button>
            </aside>
          </div>
        ) : null}
      </main>

      <SiteFooter />

      <BookingModal
        doctor={doctor}
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
      />
    </div>
  );
}
