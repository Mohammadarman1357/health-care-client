'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, Clock, CircleCheck, Video, Xmark } from '@gravity-ui/icons';
import { Button } from '@heroui/react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { FeedbackBanner } from '../ui/Primitives';

export default function BookingModal({ doctor, isOpen, onClose, onBooked }) {
  const { user } = useAuth();
  const router = useRouter();

  const consultationTypes = doctor?.consultationTypes?.length
    ? doctor.consultationTypes
    : ['Pre-booked Telemedicine'];

  const [consultationType, setConsultationType] = useState(consultationTypes[0]);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsReason, setSlotsReason] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [familyMembers, setFamilyMembers] = useState([]);
  const [familyMemberId, setFamilyMemberId] = useState('');
  const [hospitalId, setHospitalId] = useState(doctor?.hospitals?.[0]?.id || '');
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (!isOpen || !doctor) return;
    setConsultationType(doctor.consultationTypes?.[0] || 'Pre-booked Telemedicine');
    setHospitalId(doctor.hospitals?.[0]?.id || '');
    setConfirmedBooking(null);
    setError('');
    setSelectedSlot('');
  }, [isOpen, doctor?.id]);

  useEffect(() => {
    if (!isOpen || !doctor?.id || !selectedDate) return;
    let active = true;
    setSlotsLoading(true);
    setSlotsReason('');
    setSelectedSlot('');

    apiFetch(`/availability/${doctor.id}/slots?date=${selectedDate}`)
      .then((res) => {
        if (!active) return;
        setSlots(res.data?.slots || []);
        setSlotsReason(res.data?.reason || '');
      })
      .catch((err) => {
        if (!active) return;
        setSlots([]);
        setSlotsReason(err.message || 'Unable to load available slots.');
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, doctor?.id, selectedDate]);

  useEffect(() => {
    if (!isOpen || user?.role !== 'patient') return;
    apiFetch('/family-members')
      .then((res) => setFamilyMembers(res.data || []))
      .catch(() => setFamilyMembers([]));
  }, [isOpen, user?.role]);

  if (!isOpen || !doctor) return null;

  const activeFee =
    consultationType === 'Instant Telemedicine'
      ? Number(doctor.instantConsultationFee ?? doctor.consultationFee ?? 0)
      : Number(doctor.consultationFee ?? 0);

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      router.push(`/login?redirect=/doctors/${doctor.slug || doctor.id}`);
      return;
    }
    if (user.role !== 'patient') {
      setError('Only patient accounts can book medical appointments.');
      return;
    }
    if (!selectedSlot) {
      setError('Please choose an available time slot.');
      return;
    }
    if (reasonForVisit.trim().length < 3) {
      setError('Please describe the reason for your visit.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: doctor.id,
          consultationType,
          appointmentDate: selectedDate,
          slotTime: selectedSlot,
          familyMemberId: familyMemberId || null,
          hospitalId: consultationType === 'In-person / Chamber Visit' ? hospitalId || null : null,
          reasonForVisit: reasonForVisit.trim(),
          symptoms: symptoms.trim(),
        }),
      });
      setConfirmedBooking(res.data);
      if (onBooked) onBooked(res.data);
    } catch (err) {
      setError(err.message || 'Could not confirm booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl shadow-xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="booking-modal-title" className="text-lg font-semibold text-slate-900">
              Book Consultation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {doctor.name} · {doctor.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <Xmark className="w-5 h-5" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="p-6 space-y-5">
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-5 flex items-start gap-3">
              <CircleCheck className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-teal-950">
                  Appointment Reserved ({confirmedBooking.bookingCode})
                </h3>
                <p className="text-sm text-teal-900">
                  {confirmedBooking.consultationType} for {confirmedBooking.bookedForName} on{' '}
                  <span className="font-mono-tabular font-medium">
                    {confirmedBooking.appointmentDate} at {confirmedBooking.slotTime}
                  </span>
                  . Status: {confirmedBooking.status}.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button
                variant="secondary"
                onPress={onClose}
                className="border border-slate-300 bg-white text-slate-700 rounded-lg px-4 py-2 text-sm font-medium"
              >
                Close
              </Button>
              {confirmedBooking.status === 'Confirmed' &&
                confirmedBooking.consultationType !== 'In-person / Chamber Visit' && (
                  <Link
                    href={`/telemedicine/${confirmedBooking.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-sm font-medium"
                  >
                    <Video className="w-4 h-4" />
                    <span>Open Telemedicine Room</span>
                  </Link>
                )}
              <Link
                href="/dashboard/patient?tab=appointments"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
              >
                Manage in Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {!user && (
              <div className="bg-sky-50 border border-sky-200 rounded-lg px-4 py-3 text-sm text-sky-900 flex items-center justify-between gap-4">
                <span>Sign in with a Patient account to confirm your booking.</span>
                <Link
                  href={`/login?redirect=/doctors/${doctor.slug || doctor.id}`}
                  className="font-semibold underline whitespace-nowrap"
                >
                  Sign In
                </Link>
              </div>
            )}

            <FeedbackBanner type="error" message={error} onClose={() => setError('')} />

            {/* 1. Consultation Type */}
            <div>
              <label className="block text-sm font-medium text-slate-800 mb-2">
                Consultation Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {consultationTypes.map((type) => {
                  const active = consultationType === type;
                  const fee =
                    type === 'Instant Telemedicine'
                      ? doctor.instantConsultationFee ?? doctor.consultationFee
                      : doctor.consultationFee;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setConsultationType(type)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-teal-700 bg-teal-50 text-teal-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="block text-xs font-semibold">{type}</span>
                      <span className="block text-xs font-mono-tabular text-slate-500 mt-1">
                        BDT {fee}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Date & Hospital */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="booking-date"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Preferred Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="booking-date"
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    required
                  />
                </div>
              </div>

              {user?.role === 'patient' && (
                <div>
                  <label
                    htmlFor="booking-patient"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    Appointment For
                  </label>
                  <select
                    id="booking-patient"
                    value={familyMemberId}
                    onChange={(e) => setFamilyMemberId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                  >
                    <option value="">Myself ({user.name})</option>
                    {familyMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.relationship})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {consultationType === 'In-person / Chamber Visit' &&
              (doctor.hospitals || []).length > 0 && (
                <div>
                  <label
                    htmlFor="booking-hospital"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    Chamber / Hospital Location
                  </label>
                  <select
                    id="booking-hospital"
                    value={hospitalId}
                    onChange={(e) => setHospitalId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                  >
                    {doctor.hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} — {h.city}
                      </option>
                    ))}
                  </select>
                </div>
              )}

            {/* 3. Available Slots */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-500" />
                  <span>Available Slots</span>
                </label>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  {slots.filter((s) => s.isAvailable).length} open
                </span>
              </div>

              {slotsLoading ? (
                <p className="text-sm text-slate-500 py-3">Checking real-time availability...</p>
              ) : slots.length === 0 ? (
                <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  {slotsReason || 'No consultation slots published for this date.'}
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-44 overflow-y-auto p-1">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => setSelectedSlot(slot.time)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-mono-tabular font-medium border transition-colors ${
                          !slot.isAvailable
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                            : isSelected
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-teal-600'
                        }`}
                      >
                        {slot.time}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4. Reason & Symptoms */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="booking-reason"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Reason for Visit
                </label>
                <input
                  id="booking-reason"
                  type="text"
                  value={reasonForVisit}
                  onChange={(e) => setReasonForVisit(e.target.value)}
                  placeholder="e.g., Persistent headaches or blood pressure follow-up"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="booking-symptoms"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Current Symptoms (Optional)
                </label>
                <textarea
                  id="booking-symptoms"
                  rows={2}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Duration, severity, or relevant notes for the doctor"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-500 block">Consultation Fee</span>
                <span className="text-base font-bold text-slate-900 font-mono-tabular">
                  BDT {activeFee}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onPress={onClose}
                  className="border border-slate-300 bg-white text-slate-700 rounded-lg px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isDisabled={submitting || !selectedSlot}
                  className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-lg px-5 py-2 text-sm font-medium"
                >
                  {submitting ? 'Confirming...' : 'Confirm Booking'}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
