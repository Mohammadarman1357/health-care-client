'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bell,
  Calendar,
  CloudArrowUpIn,
  FileArrowDown,
  FileText,
  HeartPulse,
  Magnifier,
  PersonGear,
  PersonPlus,
  Printer,
  Pulse,
  StarFill,
  TrashBin,
  Video,
  Xmark,
} from '@gravity-ui/icons';
import { Button } from '@heroui/react';
import { useAuth } from '../../../contexts/AuthContext';
import { useSocket } from '../../../contexts/SocketContext';
import { apiFetch } from '../../../lib/api';
import { downloadPrescriptionPdf } from '../../../lib/pdfPrescription';
import DashboardShell from '../../../components/layout/DashboardShell';
import DoctorCard from '../../../components/doctors/DoctorCard';
import BookingModal from '../../../components/booking/BookingModal';
import {
  EmptyState,
  ErrorState,
  FeedbackBanner,
  ImageWithFallback,
  LoadingTableSkeleton,
  StatusLabel,
} from '../../../components/ui/Primitives';

function PatientDashboardContent() {
  const { user, isLoading, refreshSession, changePassword, setUnreadNotifications } = useAuth();
  const { latestNotification } = useSocket();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');

  const [overview, setOverview] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [history, setHistory] = useState({
    conditions: [],
    allergies: [],
    surgeries: [],
    currentMedications: [],
    emergencyNotes: '',
  });
  const [familyMembers, setFamilyMembers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [docSearch, setDocSearch] = useState('');

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
    profilePhoto: '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Interactive Modals
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [paymentProvider, setPaymentProvider] = useState('Stripe');

  // Medical history quick-add states
  const [newCondition, setNewCondition] = useState('');
  const [newAllergy, setNewAllergy] = useState('');
  const [newMed, setNewMed] = useState({ name: '', dosage: '', frequency: '' });
  const [newSurgery, setNewSurgery] = useState({ name: '', year: '', notes: '' });

  // Family member form
  const [memberForm, setMemberForm] = useState({
    name: '',
    relationship: 'Child',
    dateOfBirth: '',
    gender: 'Male',
    bloodGroup: '',
    phone: '',
    notes: '',
  });

  // Password form
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login?redirect=/dashboard/patient');
      return;
    }
    if (user.role !== 'patient') {
      router.replace(`/dashboard/${user.role}`);
    }
  }, [user, isLoading, router]);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'patient') return;
    setLoading(true);
    setError('');
    try {
      const [ovRes, apptRes, rxRes, histRes, famRes, notifRes, profRes, payRes, docRes] =
        await Promise.all([
          apiFetch('/patients/overview'),
          apiFetch('/appointments?limit=30'),
          apiFetch('/prescriptions?limit=30'),
          apiFetch('/medical-history'),
          apiFetch('/family-members'),
          apiFetch('/notifications?limit=30'),
          apiFetch('/patients/profile'),
          apiFetch('/payments?limit=20'),
          apiFetch('/doctors?limit=12'),
        ]);

      setOverview(ovRes.data);
      setAppointments(apptRes.data || []);
      setPrescriptions(rxRes.data || []);
      if (histRes.data) setHistory(histRes.data);
      setFamilyMembers(famRes.data || []);
      setNotifications(notifRes.data || []);
      setUnreadNotifications(notifRes.unreadCount || 0);
      if (profRes.data) setProfileForm(profRes.data);
      setPayments(payRes.data || []);
      setDoctors(docRes.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load patient dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user, setUnreadNotifications]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }

    const paymentState = searchParams.get('payment');
    const sessionId = searchParams.get('session_id') || '';
    const ref = searchParams.get('ref') || '';
    if (!paymentState && !sessionId) return;

    if (paymentState === 'success' || sessionId) {
      apiFetch('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId, transactionRef: ref }),
      })
        .then((res) => {
          setFeedback({
            type: res.data?.paid ? 'success' : 'error',
            message: res.data?.paid
              ? `Payment confirmed (${res.data.transactionId || ref}).`
              : `Payment status: ${res.data?.status || 'pending'}.`,
          });
          loadAll();
        })
        .catch((err) => setFeedback({ type: 'error', message: err.message }));
    } else if (paymentState === 'cancelled') {
      setFeedback({ type: 'error', message: `Payment cancelled${ref ? ` for ${ref}` : ''}.` });
    }
  }, [searchParams, loadAll]);

  useEffect(() => {
    if (latestNotification) {
      setNotifications((prev) => [latestNotification, ...prev]);
    }
  }, [latestNotification]);

  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) return;
    apiFetch(`/availability/${rescheduleTarget.doctorId}/slots?date=${rescheduleDate}`)
      .then((res) => setRescheduleSlots(res.data?.slots || []))
      .catch(() => setRescheduleSlots([]));
  }, [rescheduleTarget, rescheduleDate]);

  const handleCancelAppointment = async (apptId) => {
    setFeedback({ type: '', message: '' });
    try {
      const res = await apiFetch(`/appointments/${apptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Cancelled', reason: 'Cancelled by patient' }),
      });
      setFeedback({ type: 'success', message: res.message });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch(`/appointments/${rescheduleTarget.id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({
          appointmentDate: rescheduleDate,
          slotTime: rescheduleSlot,
          reason: 'Patient requested reschedule',
        }),
      });
      setFeedback({ type: 'success', message: res.message });
      setRescheduleTarget(null);
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: reviewTarget.id,
          rating: Number(reviewForm.rating),
          comment: reviewForm.comment,
        }),
      });
      setFeedback({ type: 'success', message: res.message });
      setReviewTarget(null);
      setReviewForm({ rating: 5, comment: '' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleInitiatePayment = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/payments/initiate', {
        method: 'POST',
        body: JSON.stringify({
          appointmentId: paymentTarget.id,
          provider: paymentProvider,
        }),
      });

      const redirectUrl = res.checkoutUrl || res.url;
      if (redirectUrl && typeof window !== 'undefined') {
        window.location.href = redirectUrl;
        return;
      }

      setFeedback({
        type: res.configured ? 'success' : 'error',
        message: res.message,
      });
      setPaymentTarget(null);
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleSaveMedicalHistory = async (nextHistory) => {
    try {
      const res = await apiFetch('/medical-history', {
        method: 'PUT',
        body: JSON.stringify(nextHistory),
      });
      setHistory(res.data);
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleAddFamilyMember = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/family-members', {
        method: 'POST',
        body: JSON.stringify(memberForm),
      });
      setFamilyMembers((prev) => [res.data, ...prev]);
      setMemberForm({
        name: '',
        relationship: 'Child',
        dateOfBirth: '',
        gender: 'Male',
        bloodGroup: '',
        phone: '',
        notes: '',
      });
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleDeleteFamilyMember = async (id) => {
    try {
      await apiFetch(`/family-members/${id}`, { method: 'DELETE' });
      setFamilyMembers((prev) => prev.filter((m) => m.id !== id));
      setFeedback({ type: 'success', message: 'Family member removed.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/patients/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm),
      });
      setProfileForm(res.data);
      await refreshSession();
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    formData.append('assetType', 'patient_profile');
    try {
      const res = await apiFetch('/uploads/image', { method: 'POST', body: formData });
      setProfileForm((prev) => ({ ...prev, profilePhoto: res.data.url }));
      setFeedback({
        type: 'success',
        message: 'Photo uploaded to ImgBB. Click Save Profile to apply.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleMarkRead = async (id) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadNotifications((c) => Math.max(0, c - 1));
  };

  const handleMarkAllRead = async () => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
  };

  const handleSearchDoctorsInsideDashboard = async (e) => {
    e.preventDefault();
    const res = await apiFetch(`/doctors?q=${encodeURIComponent(docSearch.trim())}&limit=12`);
    setDoctors(res.data || []);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      setFeedback({ type: 'success', message: 'Password updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-slate-50 p-8 max-w-5xl mx-auto">
        <LoadingTableSkeleton rows={6} />
      </div>
    );
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: Pulse },
    { id: 'discover', label: 'Find Doctors', icon: Magnifier },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'prescriptions', label: 'Prescriptions', icon: FileText },
    { id: 'history', label: 'Medical History', icon: HeartPulse },
    { id: 'family', label: 'Family Members', icon: PersonPlus },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: notifications.filter((n) => !n.isRead).length,
    },
    { id: 'profile', label: 'Profile & Security', icon: PersonGear },
  ];

  return (
    <DashboardShell
      title="Patient Care Portal"
      roleLabel="Patient"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div className="space-y-6">
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback({ type: '', message: '' })}
        />

        {error ? (
          <ErrorState message={error} onRetry={loadAll} />
        ) : loading ? (
          <LoadingTableSkeleton rows={6} />
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-slate-900">
                      Welcome back, {user.name}
                    </h2>
                    <p className="text-sm text-slate-600">
                      Manage upcoming consultations, family profiles, medical history, and
                      prescriptions.
                    </p>
                  </div>
                  <div className="w-full sm:w-64 space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-600">Profile Completion</span>
                      <span className="font-mono-tabular text-teal-700">
                        {overview?.profileCompletion ?? 0}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-700"
                        style={{ width: `${overview?.profileCompletion ?? 0}%` }}
                      />
                    </div>
                  </div>
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('discover')}
                    className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 text-left transition-colors"
                  >
                    <p className="text-xs text-slate-500">Quick Action</p>
                    <p className="text-base font-semibold text-slate-900 mt-1">
                      Book New Consultation
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 text-left transition-colors"
                  >
                    <p className="text-xs text-slate-500">Health Records</p>
                    <p className="text-base font-semibold text-slate-900 mt-1">
                      Update Medical History
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('family')}
                    className="bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-5 text-left transition-colors"
                  >
                    <p className="text-xs text-slate-500">Family Profiles</p>
                    <p className="text-base font-semibold text-slate-900 mt-1 font-mono-tabular">
                      {overview?.familyMembersCount ?? 0} Registered
                    </p>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">
                        Upcoming Appointments
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('appointments')}
                        className="text-xs font-medium text-teal-700 hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    {(overview?.upcomingAppointments || []).length === 0 ? (
                      <p className="text-sm text-slate-500">No upcoming appointments scheduled.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {overview.upcomingAppointments.map((a) => (
                          <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{a.doctorName}</p>
                              <p className="text-xs text-slate-500 font-mono-tabular">
                                {a.appointmentDate} · {a.slotTime} · {a.consultationType}
                              </p>
                            </div>
                            <StatusLabel status={a.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">
                        Recent Prescriptions
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('prescriptions')}
                        className="text-xs font-medium text-teal-700 hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    {(overview?.recentPrescriptions || []).length === 0 ? (
                      <p className="text-sm text-slate-500">
                        Digital prescriptions from completed consultations will appear here.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {overview.recentPrescriptions.map((rx) => (
                          <div key={rx.id} className="py-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {rx.doctorName} · {rx.prescriptionNumber}
                              </p>
                              <p className="text-xs text-slate-500 truncate max-w-xs">
                                {rx.diagnosis}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => downloadPrescriptionPdf(rx)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                            >
                              PDF
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}

            {/* DOCTOR DISCOVERY TAB */}
            {activeTab === 'discover' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleSearchDoctorsInsideDashboard}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3"
                >
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Search verified doctor name or specialty..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                  />
                  <Button
                    type="submit"
                    className="bg-teal-700 text-white rounded-lg px-5 py-2 text-sm font-medium"
                  >
                    Search
                  </Button>
                </form>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {doctors.map((doc) => (
                    <DoctorCard
                      key={doc.id}
                      doctor={doc}
                      onBook={(d) => setBookingDoctor(d)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* APPOINTMENTS TAB */}
            {activeTab === 'appointments' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">
                    My Appointments ({appointments.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('discover')}
                    className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium"
                  >
                    Book New Appointment
                  </button>
                </div>

                {appointments.length === 0 ? (
                  <EmptyState
                    title="No appointments yet"
                    description="Find a verified doctor and reserve your first telemedicine or chamber appointment."
                    actionLabel="Find a Doctor"
                    onAction={() => setActiveTab('discover')}
                  />
                ) : (
                  <div className="space-y-3">
                    {appointments.map((appt) => {
                      const canJoinCall =
                        ['Confirmed', 'In Progress'].includes(appt.status) &&
                        appt.consultationType !== 'In-person / Chamber Visit';
                      const canModify = ['Pending', 'Confirmed'].includes(appt.status);
                      return (
                        <div
                          key={appt.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-semibold text-slate-900">
                                {appt.doctorName}
                              </span>
                              <StatusLabel status={appt.status} />
                            </div>
                            <p className="text-xs text-slate-500 font-mono-tabular">
                              {appt.bookingCode} · {appt.appointmentDate} at {appt.slotTime} ·{' '}
                              {appt.consultationType} · Patient: {appt.bookedForName} (
                              {appt.bookedForRelation})
                            </p>
                            <p className="text-xs text-slate-600">
                              Reason: {appt.reasonForVisit} · Fee: BDT {appt.fee} ({appt.paymentStatus})
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {canJoinCall && (
                              <Link
                                href={`/telemedicine/${appt.id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-medium whitespace-nowrap"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>Join Video Call</span>
                              </Link>
                            )}
                            {appt.paymentStatus !== 'paid' && canModify && (
                              <button
                                type="button"
                                onClick={() => setPaymentTarget(appt)}
                                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                              >
                                Pay Fee
                              </button>
                            )}
                            {canModify && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRescheduleTarget(appt);
                                    setRescheduleDate(appt.appointmentDate);
                                    setRescheduleSlot('');
                                  }}
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                                >
                                  Reschedule
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCancelAppointment(appt.id)}
                                  className="px-3 py-2 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {appt.status === 'Completed' && (
                              <button
                                type="button"
                                onClick={() => setReviewTarget(appt)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-xs font-medium text-amber-900 whitespace-nowrap"
                              >
                                <StarFill className="w-3 h-3 text-amber-600" />
                                <span>Leave Review</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {payments.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 mt-6">
                    <h3 className="text-sm font-semibold text-slate-900">Payment Records</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-4">Reference</th>
                            <th className="py-2 pr-4">Doctor</th>
                            <th className="py-2 pr-4">Gateway</th>
                            <th className="py-2 pr-4 text-right">Amount</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {payments.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2.5 pr-4 font-mono-tabular">{p.transactionRef}</td>
                              <td className="py-2.5 pr-4">{p.doctorName}</td>
                              <td className="py-2.5 pr-4">{p.provider}</td>
                              <td className="py-2.5 pr-4 text-right font-mono-tabular">
                                BDT {p.amount}
                              </td>
                              <td className="py-2.5">
                                <StatusLabel status={p.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PRESCRIPTIONS TAB */}
            {activeTab === 'prescriptions' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Digital Prescriptions ({prescriptions.length})
                </h2>
                {prescriptions.length === 0 ? (
                  <EmptyState
                    title="No prescriptions yet"
                    description="After a doctor issues a digital prescription for your consultation, you can view, print, and download its PDF here."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {prescriptions.map((rx) => (
                      <div
                        key={rx.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-mono-tabular text-teal-700 font-semibold">
                              {rx.prescriptionNumber} · {rx.consultationDate}
                            </p>
                            <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                              {rx.doctorName}
                            </h3>
                            <p className="text-xs text-slate-500">Patient: {rx.patientName}</p>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700">
                          <span className="font-medium">Diagnosis:</span> {rx.diagnosis}
                        </p>
                        <p className="text-xs text-slate-500 font-mono-tabular">
                          {(rx.medications || []).length} prescribed medications
                        </p>
                        <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedPrescription(rx)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadPrescriptionPdf(rx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
                          >
                            <FileArrowDown className="w-3.5 h-3.5" />
                            <span>Download PDF</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* MEDICAL HISTORY TAB */}
            {activeTab === 'history' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Medical History</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Accessible only to you and physicians assigned to your appointments.
                  </p>
                </div>

                {/* Conditions */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-800">
                    Existing Conditions
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newCondition}
                      onChange={(e) => setNewCondition(e.target.value)}
                      placeholder="e.g., Type 2 Diabetes, Hypertension"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newCondition.trim()) return;
                        const next = {
                          ...history,
                          conditions: [...(history.conditions || []), newCondition.trim()],
                        };
                        setNewCondition('');
                        handleSaveMedicalHistory(next);
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(history.conditions || []).map((c, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs text-slate-800"
                      >
                        {c}
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveMedicalHistory({
                              ...history,
                              conditions: history.conditions.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-500 hover:text-red-700"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Allergies */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <label className="block text-sm font-medium text-slate-800">Allergies</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newAllergy}
                      onChange={(e) => setNewAllergy(e.target.value)}
                      placeholder="e.g., Penicillin, Sulfa drugs"
                      className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newAllergy.trim()) return;
                        const next = {
                          ...history,
                          allergies: [...(history.allergies || []), newAllergy.trim()],
                        };
                        setNewAllergy('');
                        handleSaveMedicalHistory(next);
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(history.allergies || []).map((a, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-red-50 border border-red-200 text-xs text-red-800"
                      >
                        {a}
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveMedicalHistory({
                              ...history,
                              allergies: history.allergies.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Current Medications */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <label className="block text-sm font-medium text-slate-800">
                    Current Medications
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={newMed.name}
                      onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                      placeholder="Medication name"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newMed.dosage}
                      onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                      placeholder="Dosage"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newMed.frequency}
                      onChange={(e) => setNewMed({ ...newMed, frequency: e.target.value })}
                      placeholder="Frequency"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMed.name.trim()) return;
                        const next = {
                          ...history,
                          currentMedications: [...(history.currentMedications || []), newMed],
                        };
                        setNewMed({ name: '', dosage: '', frequency: '' });
                        handleSaveMedicalHistory(next);
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                    >
                      Add Medication
                    </button>
                  </div>
                  {(history.currentMedications || []).map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                    >
                      <span>
                        <strong>{m.name}</strong> {m.dosage ? `· ${m.dosage}` : ''}{' '}
                        {m.frequency ? `· ${m.frequency}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveMedicalHistory({
                            ...history,
                            currentMedications: history.currentMedications.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-red-700 font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* Previous Surgeries */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <label className="block text-sm font-medium text-slate-800">
                    Previous Surgeries
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={newSurgery.name}
                      onChange={(e) => setNewSurgery({ ...newSurgery, name: e.target.value })}
                      placeholder="Procedure"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newSurgery.year}
                      onChange={(e) => setNewSurgery({ ...newSurgery, year: e.target.value })}
                      placeholder="Year"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newSurgery.notes}
                      onChange={(e) => setNewSurgery({ ...newSurgery, notes: e.target.value })}
                      placeholder="Notes"
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSurgery.name.trim()) return;
                        const next = {
                          ...history,
                          surgeries: [...(history.surgeries || []), newSurgery],
                        };
                        setNewSurgery({ name: '', year: '', notes: '' });
                        handleSaveMedicalHistory(next);
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                    >
                      Add Surgery
                    </button>
                  </div>
                  {(history.surgeries || []).map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                    >
                      <span>
                        <strong>{s.name}</strong> {s.year ? `(${s.year})` : ''}{' '}
                        {s.notes ? `· ${s.notes}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveMedicalHistory({
                            ...history,
                            surgeries: history.surgeries.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-red-700 font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* Emergency Notes */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <label className="block text-sm font-medium text-slate-800">
                    Emergency Medical Notes
                  </label>
                  <textarea
                    rows={3}
                    value={history.emergencyNotes || ''}
                    onChange={(e) => setHistory({ ...history, emergencyNotes: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <Button
                    onPress={() => handleSaveMedicalHistory(history)}
                    className="bg-teal-700 text-white rounded-lg px-4 py-2 text-sm font-medium"
                  >
                    Save Medical History
                  </Button>
                </div>
              </div>
            )}

            {/* FAMILY MEMBERS TAB */}
            {activeTab === 'family' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-slate-900">Add Family Member</h2>
                  <form onSubmit={handleAddFamilyMember} className="space-y-3">
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={memberForm.name}
                      onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={memberForm.relationship}
                        onChange={(e) =>
                          setMemberForm({ ...memberForm, relationship: e.target.value })
                        }
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Child">Child</option>
                        <option value="Spouse">Spouse</option>
                        <option value="Parent">Parent</option>
                        <option value="Sibling">Sibling</option>
                        <option value="Other">Other</option>
                      </select>
                      <select
                        value={memberForm.gender}
                        onChange={(e) => setMemberForm({ ...memberForm, gender: e.target.value })}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="date"
                        required
                        value={memberForm.dateOfBirth}
                        onChange={(e) =>
                          setMemberForm({ ...memberForm, dateOfBirth: e.target.value })
                        }
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <select
                        value={memberForm.bloodGroup}
                        onChange={(e) =>
                          setMemberForm({ ...memberForm, bloodGroup: e.target.value })
                        }
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">Blood Group</option>
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      placeholder="Notes (optional)"
                      value={memberForm.notes}
                      onChange={(e) => setMemberForm({ ...memberForm, notes: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <Button
                      type="submit"
                      className="w-full bg-teal-700 text-white rounded-lg py-2 text-sm font-medium"
                    >
                      Save Family Member
                    </Button>
                  </form>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <h2 className="text-base font-semibold text-slate-900">
                    Registered Family Members ({familyMembers.length})
                  </h2>
                  {familyMembers.length === 0 ? (
                    <EmptyState
                      title="No family members added"
                      description="Add dependents or parents to book consultations on their behalf."
                    />
                  ) : (
                    familyMembers.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4"
                      >
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{m.name}</h3>
                          <p className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                            {m.relationship} · {m.gender} · DOB: {m.dateOfBirth}
                            {m.bloodGroup ? ` · ${m.bloodGroup}` : ''}
                          </p>
                          {m.notes && <p className="text-xs text-slate-600 mt-1">{m.notes}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteFamilyMember(m.id)}
                          className="p-2 rounded-lg text-red-700 hover:bg-red-50"
                          aria-label={`Delete ${m.name}`}
                        >
                          <TrashBin className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* NOTIFICATIONS TAB */}
            {activeTab === 'notifications' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Notifications</h2>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-xs font-medium text-teal-700 hover:underline"
                  >
                    Mark all as read
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-sm text-slate-500">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`py-3.5 flex items-start justify-between gap-4 ${
                          n.isRead ? 'opacity-70' : ''
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                          <p className="text-[11px] font-mono-tabular text-slate-400 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(n.id)}
                            className="text-xs text-teal-700 font-medium whitespace-nowrap"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PROFILE & SECURITY TAB */}
            {activeTab === 'profile' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveProfile}
                  className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <h2 className="text-lg font-semibold text-slate-900">Personal Profile</h2>
                  <div className="flex items-center gap-4">
                    <ImageWithFallback
                      src={profileForm.profilePhoto}
                      alt={profileForm.name || user.name}
                      fallbackTitle={profileForm.name || user.name}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <CloudArrowUpIn className="w-4 h-4" />
                        <span>Upload Profile Photo (ImgBB)</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={profileForm.dateOfBirth}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, dateOfBirth: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
                      <select
                        value={profileForm.gender}
                        onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Blood Group
                      </label>
                      <select
                        value={profileForm.bloodGroup}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, bloodGroup: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">Select</option>
                        {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Address
                      </label>
                      <input
                        type="text"
                        value={profileForm.address}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, address: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      placeholder="Emergency Contact Name"
                      value={profileForm.emergencyContactName}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, emergencyContactName: e.target.value })
                      }
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Emergency Phone"
                      value={profileForm.emergencyContactPhone}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, emergencyContactPhone: e.target.value })
                      }
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Relationship"
                      value={profileForm.emergencyContactRelation}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          emergencyContactRelation: e.target.value,
                        })
                      }
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="bg-teal-700 text-white rounded-lg px-5 py-2 text-sm font-medium"
                  >
                    Save Profile
                  </Button>
                </form>

                <form
                  onSubmit={handleChangePassword}
                  className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <h3 className="text-base font-semibold text-slate-900">Change Password</h3>
                  <input
                    type="password"
                    required
                    placeholder="Current Password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="New Password (min 8 chars)"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <Button
                    type="submit"
                    className="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium"
                  >
                    Update Password
                  </Button>
                </form>
              </div>
            )}
          </>
        )}
      </div>

      {/* Booking Modal */}
      <BookingModal
        doctor={bookingDoctor}
        isOpen={Boolean(bookingDoctor)}
        onClose={() => setBookingDoctor(null)}
        onBooked={() => loadAll()}
      />

      {/* Prescription View Modal */}
      {selectedPrescription && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-mono-tabular text-teal-700 font-semibold">
                  {selectedPrescription.prescriptionNumber} · {selectedPrescription.consultationDate}
                </p>
                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  {selectedPrescription.doctorName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedPrescription.doctorTitle} · Reg:{' '}
                  {selectedPrescription.doctorRegistrationNumber || 'Verified'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPrescription(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 no-print"
              >
                <Xmark className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm space-y-1">
              <p>
                <strong>Patient:</strong> {selectedPrescription.patientName}
              </p>
              <p>
                <strong>Diagnosis:</strong> {selectedPrescription.diagnosis}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">Prescribed Medications</h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {(selectedPrescription.medications || []).map((m, idx) => (
                  <div key={idx} className="p-3 text-xs space-y-0.5">
                    <p className="font-semibold text-slate-900">
                      {idx + 1}. {m.name} ({m.dosage})
                    </p>
                    <p className="text-slate-600">
                      {m.frequency} · {m.duration}
                    </p>
                    {m.instructions && <p className="text-slate-500">{m.instructions}</p>}
                  </div>
                ))}
              </div>
            </div>

            {selectedPrescription.followUpDate && (
              <p className="text-xs text-slate-700 font-mono-tabular">
                Follow-up Date: {selectedPrescription.followUpDate}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => downloadPrescriptionPdf(selectedPrescription)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium"
              >
                <FileArrowDown className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              Review {reviewTarget.doctorName}
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Rating (1–5)</label>
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Your Review</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <Button type="submit" className="bg-teal-700 text-white rounded-lg px-4 py-2 text-xs">
                Submit Review
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRescheduleSubmit}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">Reschedule Appointment</h2>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
              {rescheduleSlots
                .filter((s) => s.isAvailable)
                .map((s) => (
                  <button
                    key={s.time}
                    type="button"
                    onClick={() => setRescheduleSlot(s.time)}
                    className={`py-2 rounded text-xs font-mono-tabular border ${
                      rescheduleSlot === s.time
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'border-slate-300'
                    }`}
                  >
                    {s.time}
                  </button>
                ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <Button
                type="submit"
                isDisabled={!rescheduleSlot}
                className="bg-teal-700 text-white rounded-lg px-4 py-2 text-xs"
              >
                Confirm New Slot
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Payment Initiation Modal */}
      {paymentTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleInitiatePayment}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              Consultation Payment (BDT {paymentTarget.fee})
            </h2>
            <p className="text-xs text-slate-600">
              Select a payment gateway. Transactions are recorded and verified exclusively by the
              server gateway integration.
            </p>
            <select
              value={paymentProvider}
              onChange={(e) => setPaymentProvider(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Stripe">Stripe (Card)</option>
              <option value="bKash">bKash</option>
              <option value="SSLCommerz">SSLCommerz</option>
              <option value="Card">Debit / Credit Card</option>
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <Button type="submit" className="bg-teal-700 text-white rounded-lg px-4 py-2 text-xs">
                Initiate Payment
              </Button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

export default function PatientDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 max-w-5xl mx-auto">
          <LoadingTableSkeleton rows={6} />
        </div>
      }
    >
      <PatientDashboardContent />
    </Suspense>
  );
}