'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Bell,
  Calendar,
  Clock,
  CloudArrowUpIn,
  FileArrowDown,
  FileText,
  PersonGear,
  PersonPlus,
  Pulse,
  ShieldExclamation,
  StarFill,
  Video,
  Xmark,
} from '@gravity-ui/icons';
import { Button } from '@heroui/react';
import { useAuth } from '../../../contexts/AuthContext';
import { useSocket } from '../../../contexts/SocketContext';
import { apiFetch } from '../../../lib/api';
import { downloadPrescriptionPdf } from '../../../lib/pdfPrescription';
import DashboardShell from '../../../components/layout/DashboardShell';
import {
  EmptyState,
  ErrorState,
  FeedbackBanner,
  ImageWithFallback,
  LoadingTableSkeleton,
  StatusLabel,
} from '../../../components/ui/Primitives';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function DoctorDashboardContent() {
  const { user, isLoading, refreshSession, changePassword, setUnreadNotifications } = useAuth();
  const { latestNotification } = useSocket();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');

  const [overview, setOverview] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedPatientDetail, setSelectedPatientDetail] = useState(null);
  const [earnings, setEarnings] = useState({ summary: {}, payments: [], transactions: [] });
  const [reviewsData, setReviewsData] = useState({ ratingAverage: 0, reviewCount: 0, reviews: [] });
  const [notifications, setNotifications] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [hospitals, setHospitals] = useState([]);

  const [profileForm, setProfileForm] = useState({
    name: '',
    title: '',
    bio: '',
    qualifications: '',
    specialtyIds: [],
    hospitalIds: [],
    experienceYears: 0,
    registrationNumber: '',
    chamberAddress: '',
    chamberScheduleNote: '',
    consultationFee: 800,
    instantConsultationFee: 600,
    consultationTypes: ['Pre-booked Telemedicine'],
    profilePhoto: '',
  });
  const [verificationInfo, setVerificationInfo] = useState(null);

  const [availability, setAvailability] = useState(null);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [newLeave, setNewLeave] = useState({ startDate: '', endDate: '', reason: '' });

  // Prescription writer state
  const [rxTargetAppt, setRxTargetAppt] = useState(null);
  const [rxForm, setRxForm] = useState({
    diagnosis: '',
    chiefComplaints: '',
    bloodPressure: '',
    pulse: '',
    temperature: '',
    weight: '',
    medications: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
    labTestsText: '',
    followUpDate: '',
    additionalNotes: '',
    markAppointmentCompleted: true,
  });

  // Status rejection/cancellation reason modal
  const [reasonTarget, setReasonTarget] = useState(null);
  const [reasonText, setReasonText] = useState('');
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login?redirect=/dashboard/doctor');
      return;
    }
    if (user.role !== 'doctor') {
      router.replace(`/dashboard/${user.role}`);
    }
  }, [user, isLoading, router]);

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'doctor') return;
    setLoading(true);
    setError('');
    try {
      const [
        ovRes,
        apptRes,
        rxRes,
        availRes,
        patRes,
        earnRes,
        revRes,
        profRes,
        notifRes,
        specRes,
        hospRes,
      ] = await Promise.all([
        apiFetch('/doctors/me/overview'),
        apiFetch('/appointments?limit=40'),
        apiFetch('/prescriptions?limit=30'),
        apiFetch('/availability/me'),
        apiFetch('/doctors/me/patients'),
        apiFetch('/doctors/me/earnings'),
        apiFetch('/doctors/me/reviews'),
        apiFetch('/doctors/me/profile'),
        apiFetch('/notifications?limit=30'),
        apiFetch('/specialties'),
        apiFetch('/hospitals?limit=50'),
      ]);

      setOverview(ovRes.data);
      setAppointments(apptRes.data || []);
      setPrescriptions(rxRes.data || []);
      setAvailability(availRes.data);
      setPatients(patRes.data || []);
      setEarnings(earnRes.data || { summary: {}, payments: [], transactions: [] });
      setReviewsData(revRes.data || { ratingAverage: 0, reviewCount: 0, reviews: [] });
      setNotifications(notifRes.data || []);
      setUnreadNotifications(notifRes.unreadCount || 0);
      setSpecialties(specRes.data || []);
      setHospitals(hospRes.data || []);

      const p = profRes.data?.profile;
      if (p) {
        setProfileForm({
          name: p.name || '',
          title: p.title || '',
          bio: p.bio || '',
          qualifications: (p.qualifications || []).join(', '),
          specialtyIds: p.specialtyIds || [],
          hospitalIds: p.hospitalIds || [],
          experienceYears: p.experienceYears || 0,
          registrationNumber: p.registrationNumber || '',
          chamberAddress: p.chamberAddress || '',
          chamberScheduleNote: p.chamberScheduleNote || '',
          consultationFee: p.consultationFee ?? 800,
          instantConsultationFee: p.instantConsultationFee ?? 600,
          consultationTypes: p.consultationTypes || ['Pre-booked Telemedicine'],
          profilePhoto: p.profilePhoto || '',
        });
      }
      setVerificationInfo(profRes.data?.verification || null);
    } catch (err) {
      setError(err.message || 'Unable to load doctor dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user, setUnreadNotifications]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (latestNotification) {
      setNotifications((prev) => [latestNotification, ...prev]);
    }
  }, [latestNotification]);

  const handleStatusChange = async (apptId, status, reason = '') => {
    try {
      const res = await apiFetch(`/appointments/${apptId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      });
      setFeedback({ type: 'success', message: res.message });
      setReasonTarget(null);
      setReasonText('');
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        appointmentId: rxTargetAppt.id,
        diagnosis: rxForm.diagnosis,
        chiefComplaints: rxForm.chiefComplaints,
        vitals: {
          bloodPressure: rxForm.bloodPressure,
          pulse: rxForm.pulse,
          temperature: rxForm.temperature,
          weight: rxForm.weight,
        },
        medications: rxForm.medications.filter((m) => m.name.trim()),
        labTests: rxForm.labTestsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        followUpDate: rxForm.followUpDate,
        additionalNotes: rxForm.additionalNotes,
        markAppointmentCompleted: rxForm.markAppointmentCompleted,
      };
      const res = await apiFetch('/prescriptions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setFeedback({ type: 'success', message: res.message });
      setRxTargetAppt(null);
      setRxForm({
        diagnosis: '',
        chiefComplaints: '',
        bloodPressure: '',
        pulse: '',
        temperature: '',
        weight: '',
        medications: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
        labTestsText: '',
        followUpDate: '',
        additionalNotes: '',
        markAppointmentCompleted: true,
      });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/availability/me', {
        method: 'PUT',
        body: JSON.stringify(availability),
      });
      setFeedback({ type: 'success', message: res.message });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleViewPatientDetail = async (patientId) => {
    try {
      const res = await apiFetch(`/doctors/me/patients/${patientId}`);
      setSelectedPatientDetail(res.data);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/doctors/me/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...profileForm,
          qualifications: profileForm.qualifications
            .split(',')
            .map((q) => q.trim())
            .filter(Boolean),
          experienceYears: Number(profileForm.experienceYears || 0),
          consultationFee: Number(profileForm.consultationFee || 0),
          instantConsultationFee: Number(profileForm.instantConsultationFee || 0),
        }),
      });
      setFeedback({ type: 'success', message: res.message });
      await refreshSession();
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    fd.append('assetType', 'doctor_profile');
    try {
      const res = await apiFetch('/uploads/image', { method: 'POST', body: fd });
      setProfileForm((prev) => ({ ...prev, profilePhoto: res.data.url }));
      setFeedback({ type: 'success', message: 'Photo uploaded. Click Save Profile to publish.' });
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

  const doctorProfile = overview?.doctorProfile;
  const navItems = [
    { id: 'overview', label: 'Clinical Overview', icon: Pulse },
    {
      id: 'appointments',
      label: 'Appointments',
      icon: Calendar,
      badge: overview?.metrics?.pendingRequests || 0,
    },
    { id: 'availability', label: 'Availability & Fees', icon: Clock },
    { id: 'prescriptions', label: 'Prescriptions', icon: FileText },
    { id: 'patients', label: 'Patients', icon: PersonPlus },
    { id: 'earnings', label: 'Earnings', icon: FileArrowDown },
    { id: 'reviews', label: 'Reviews', icon: StarFill },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: notifications.filter((n) => !n.isRead).length,
    },
    { id: 'profile', label: 'Profile & Credentials', icon: PersonGear },
  ];

  return (
    <DashboardShell
      title="Doctor Clinical Console"
      roleLabel="Physician"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div className="space-y-6">
        {/* Verification Status Alert */}
        {doctorProfile && doctorProfile.verificationStatus !== 'approved' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
            <ShieldExclamation className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950 space-y-1">
              <p className="font-semibold">
                Account Verification Status: {doctorProfile.verificationStatus.toUpperCase()}
              </p>
              <p className="text-xs text-amber-900">
                {doctorProfile.verificationNotes ||
                  'Your profile is hidden from public booking until an administrator approves your credentials.'}
              </p>
            </div>
          </div>
        )}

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
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Appointments', value: overview?.metrics?.totalAppointments ?? 0 },
                    { label: "Today's Visits", value: overview?.metrics?.todaysCount ?? 0 },
                    { label: 'Pending Requests', value: overview?.metrics?.pendingRequests ?? 0 },
                    { label: 'Completed Visits', value: overview?.metrics?.completedAppointments ?? 0 },
                    { label: 'Total Patients', value: overview?.metrics?.totalPatients ?? 0 },
                    {
                      label: 'Confirmed Earnings',
                      value: `BDT ${overview?.metrics?.completedRevenue ?? 0}`,
                    },
                    {
                      label: 'Pending Payments',
                      value: `BDT ${overview?.metrics?.pendingRevenue ?? 0}`,
                    },
                    {
                      label: 'Average Rating',
                      value: doctorProfile?.ratingAverage ? `${doctorProfile.ratingAverage}/5` : '—',
                    },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white border border-slate-200 rounded-xl p-5"
                    >
                      <p className="text-xs text-slate-500">{kpi.label}</p>
                      <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="text-base font-semibold text-slate-900">Today's Schedule</h2>
                    {(overview?.todaysAppointments || []).length === 0 ? (
                      <p className="text-sm text-slate-500">No appointments scheduled for today.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {overview.todaysAppointments.map((a) => (
                          <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {a.bookedForName}
                              </p>
                              <p className="text-xs text-slate-500 font-mono-tabular">
                                {a.slotTime} · {a.consultationType}
                              </p>
                            </div>
                            <StatusLabel status={a.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="text-base font-semibold text-slate-900">Upcoming Queue</h2>
                    {(overview?.upcomingAppointments || []).length === 0 ? (
                      <p className="text-sm text-slate-500">No upcoming appointments.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {overview.upcomingAppointments.map((a) => (
                          <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {a.bookedForName}
                              </p>
                              <p className="text-xs text-slate-500 font-mono-tabular">
                                {a.appointmentDate} at {a.slotTime}
                              </p>
                            </div>
                            <StatusLabel status={a.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}

            {/* APPOINTMENTS */}
            {activeTab === 'appointments' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Appointment Requests & History ({appointments.length})
                </h2>
                {appointments.length === 0 ? (
                  <EmptyState
                    title="No appointments yet"
                    description="Booked consultations will appear here once patients select your available slots."
                  />
                ) : (
                  <div className="space-y-3">
                    {appointments.map((appt) => {
                      const isTelemed = appt.consultationType !== 'In-person / Chamber Visit';
                      return (
                        <div
                          key={appt.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-semibold text-slate-900">
                                {appt.bookedForName}
                              </span>
                              <StatusLabel status={appt.status} />
                            </div>
                            <p className="text-xs text-slate-500 font-mono-tabular">
                              {appt.bookingCode} · {appt.appointmentDate} at {appt.slotTime} ·{' '}
                              {appt.consultationType}
                            </p>
                            <p className="text-xs text-slate-600">
                              Reason: {appt.reasonForVisit}{' '}
                              {appt.symptoms ? `· Symptoms: ${appt.symptoms}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {appt.status === 'Pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(appt.id, 'Confirmed')}
                                  className="px-3 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReasonTarget({ id: appt.id, nextStatus: 'Rejected' })
                                  }
                                  className="px-3 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-medium"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {['Confirmed', 'In Progress'].includes(appt.status) && (
                              <>
                                {isTelemed && (
                                  <Link
                                    href={`/telemedicine/${appt.id}`}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-700 text-white text-xs font-medium"
                                  >
                                    <Video className="w-3.5 h-3.5" />
                                    <span>Start Video Call</span>
                                  </Link>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setRxTargetAppt(appt)}
                                  className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                                >
                                  Write Prescription
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(appt.id, 'Completed')}
                                  className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium"
                                >
                                  Complete
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReasonTarget({ id: appt.id, nextStatus: 'Cancelled' })
                                  }
                                  className="px-3 py-2 rounded-lg border border-red-200 text-red-700 text-xs font-medium"
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                            {appt.status === 'Completed' && (
                              <button
                                type="button"
                                onClick={() => setRxTargetAppt(appt)}
                                className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium"
                              >
                                Issue Prescription
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* AVAILABILITY */}
            {activeTab === 'availability' && availability && (
              <form
                onSubmit={handleSaveAvailability}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      Availability, Slots & Fees
                    </h2>
                    <p className="text-xs text-slate-500">
                      Configure weekly consultation hours, breaks, leave dates, and fees.
                    </p>
                  </div>
                  <Button
                    type="submit"
                    className="bg-teal-700 text-white rounded-lg px-5 py-2 text-sm font-medium"
                  >
                    Save Schedule
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Slot Duration (mins)
                    </label>
                    <input
                      type="number"
                      min="10"
                      max="90"
                      value={availability.slotDurationMinutes}
                      onChange={(e) =>
                        setAvailability({
                          ...availability,
                          slotDurationMinutes: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Standard / Chamber Fee (BDT)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={availability.consultationFee ?? 800}
                      onChange={(e) =>
                        setAvailability({
                          ...availability,
                          consultationFee: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Instant Telemedicine Fee (BDT)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={availability.instantConsultationFee ?? 600}
                      onChange={(e) =>
                        setAvailability({
                          ...availability,
                          instantConsultationFee: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(availability.instantAvailable)}
                        onChange={(e) =>
                          setAvailability({
                            ...availability,
                            instantAvailable: e.target.checked,
                          })
                        }
                      />
                      <span>Accept Instant Telemedicine</span>
                    </label>
                  </div>
                </div>

                {/* Weekly Schedule */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <h3 className="text-sm font-semibold text-slate-900">Weekly Schedule</h3>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {DAYS.map((day) => {
                      const d = availability.weeklySchedule?.[day] || {
                        isAvailable: false,
                        startTime: '09:00',
                        endTime: '17:00',
                      };
                      return (
                        <div
                          key={day}
                          className="p-3 flex flex-wrap items-center justify-between gap-4 text-sm"
                        >
                          <label className="inline-flex items-center gap-2.5 w-36 capitalize font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={d.isAvailable}
                              onChange={(e) =>
                                setAvailability({
                                  ...availability,
                                  weeklySchedule: {
                                    ...availability.weeklySchedule,
                                    [day]: { ...d, isAvailable: e.target.checked },
                                  },
                                })
                              }
                            />
                            <span>{day}</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={d.startTime}
                              disabled={!d.isAvailable}
                              onChange={(e) =>
                                setAvailability({
                                  ...availability,
                                  weeklySchedule: {
                                    ...availability.weeklySchedule,
                                    [day]: { ...d, startTime: e.target.value },
                                  },
                                })
                              }
                              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono-tabular disabled:opacity-40"
                            />
                            <span className="text-xs text-slate-400">to</span>
                            <input
                              type="time"
                              value={d.endTime}
                              disabled={!d.isAvailable}
                              onChange={(e) =>
                                setAvailability({
                                  ...availability,
                                  weeklySchedule: {
                                    ...availability.weeklySchedule,
                                    [day]: { ...d, endTime: e.target.value },
                                  },
                                })
                              }
                              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono-tabular disabled:opacity-40"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Blocked Dates & Leave */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">Blocked Dates</h3>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={newBlockedDate}
                        onChange={(e) => setNewBlockedDate(e.target.value)}
                        className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newBlockedDate) return;
                          setAvailability({
                            ...availability,
                            blockedDates: Array.from(
                              new Set([...(availability.blockedDates || []), newBlockedDate])
                            ),
                          });
                          setNewBlockedDate('');
                        }}
                        className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                      >
                        Block
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(availability.blockedDates || []).map((bd) => (
                        <span
                          key={bd}
                          className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-xs font-mono-tabular"
                        >
                          {bd}
                          <button
                            type="button"
                            onClick={() =>
                              setAvailability({
                                ...availability,
                                blockedDates: availability.blockedDates.filter((d) => d !== bd),
                              })
                            }
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">Leave Ranges</h3>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="date"
                        value={newLeave.startDate}
                        onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })}
                        className="px-2 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <input
                        type="date"
                        value={newLeave.endDate}
                        onChange={(e) => setNewLeave({ ...newLeave, endDate: e.target.value })}
                        className="px-2 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newLeave.startDate || !newLeave.endDate) return;
                          setAvailability({
                            ...availability,
                            leaveRanges: [...(availability.leaveRanges || []), newLeave],
                          });
                          setNewLeave({ startDate: '', endDate: '', reason: '' });
                        }}
                        className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium"
                      >
                        Add Leave
                      </button>
                    </div>
                    {(availability.leaveRanges || []).map((lr, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono-tabular"
                      >
                        <span>
                          {lr.startDate} → {lr.endDate}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAvailability({
                              ...availability,
                              leaveRanges: availability.leaveRanges.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </form>
            )}

            {/* PRESCRIPTIONS */}
            {activeTab === 'prescriptions' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Issued Digital Prescriptions ({prescriptions.length})
                </h2>
                {prescriptions.length === 0 ? (
                  <EmptyState
                    title="No prescriptions issued yet"
                    description="Open any Confirmed or In-Progress appointment and click Write Prescription."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {prescriptions.map((rx) => (
                      <div
                        key={rx.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
                      >
                        <p className="text-xs font-mono-tabular text-teal-700 font-semibold">
                          {rx.prescriptionNumber} · {rx.consultationDate}
                        </p>
                        <h3 className="text-base font-semibold text-slate-900">
                          Patient: {rx.patientName}
                        </h3>
                        <p className="text-xs text-slate-600">Diagnosis: {rx.diagnosis}</p>
                        <button
                          type="button"
                          onClick={() => downloadPrescriptionPdf(rx)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium mt-2"
                        >
                          <FileArrowDown className="w-3.5 h-3.5" />
                          <span>Download PDF</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PATIENTS */}
            {activeTab === 'patients' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 space-y-3">
                  <h2 className="text-lg font-semibold text-slate-900">
                    Authorized Patients ({patients.length})
                  </h2>
                  {patients.length === 0 ? (
                    <EmptyState
                      title="No patient records"
                      description="Patient records appear here strictly for patients who have booked an appointment with you."
                    />
                  ) : (
                    patients.map((p) => (
                      <button
                        key={p.patientId}
                        type="button"
                        onClick={() => handleViewPatientDetail(p.patientId)}
                        className="w-full text-left bg-white border border-slate-200 hover:border-teal-600 rounded-xl p-4 space-y-1 transition-colors"
                      >
                        <p className="text-sm font-semibold text-slate-900">{p.patientName}</p>
                        <p className="text-xs text-slate-500 font-mono-tabular">
                          {p.totalVisits} visits · Last: {p.lastAppointmentDate}
                        </p>
                      </button>
                    ))
                  )}
                </div>

                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                  {!selectedPatientDetail ? (
                    <p className="text-sm text-slate-500">
                      Select an authorized patient to review their medical history and visit
                      timeline.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-900">
                        {selectedPatientDetail.profile?.name || 'Patient Record'}
                      </h3>
                      <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 border-b border-slate-100 pb-3">
                        <span>Gender: {selectedPatientDetail.profile?.gender || 'N/A'}</span>
                        <span>Blood Group: {selectedPatientDetail.profile?.bloodGroup || 'N/A'}</span>
                        <span>DOB: {selectedPatientDetail.profile?.dateOfBirth || 'N/A'}</span>
                        <span>Phone: {selectedPatientDetail.profile?.phone || 'N/A'}</span>
                      </div>
                      <div className="text-xs space-y-2">
                        <p>
                          <strong>Conditions:</strong>{' '}
                          {(selectedPatientDetail.medicalHistory?.conditions || []).join(', ') ||
                            'None listed'}
                        </p>
                        <p>
                          <strong>Allergies:</strong>{' '}
                          {(selectedPatientDetail.medicalHistory?.allergies || []).join(', ') ||
                            'None listed'}
                        </p>
                        <p>
                          <strong>Current Medications:</strong>{' '}
                          {(selectedPatientDetail.medicalHistory?.currentMedications || [])
                            .map((m) => `${m.name} (${m.dosage})`)
                            .join(', ') || 'None listed'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* EARNINGS */}
            {activeTab === 'earnings' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">Confirmed Earnings</p>
                    <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                      BDT {earnings.summary?.totalEarnings || 0}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">Pending Gateway Settlement</p>
                    <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                      BDT {earnings.summary?.pendingPayments || 0}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">Completed Payments</p>
                    <p className="text-2xl font-bold text-slate-900 font-mono-tabular mt-1">
                      {earnings.summary?.completedPaymentsCount || 0}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h2 className="text-base font-semibold text-slate-900 mb-4">
                    Transaction History
                  </h2>
                  {(earnings.transactions || []).length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No payment transactions recorded yet. Real transactions appear once patients
                      initiate consultation payments.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-4">Ref</th>
                            <th className="py-2 pr-4">Gateway</th>
                            <th className="py-2 pr-4 text-right">Amount</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {earnings.transactions.map((t) => (
                            <tr key={t.id}>
                              <td className="py-2.5 pr-4 font-mono-tabular">{t.transactionRef}</td>
                              <td className="py-2.5 pr-4">{t.provider}</td>
                              <td className="py-2.5 pr-4 text-right font-mono-tabular">
                                BDT {t.amount}
                              </td>
                              <td className="py-2.5">
                                <StatusLabel status={t.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* REVIEWS */}
            {activeTab === 'reviews' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Patient Reviews</h2>
                  <span className="text-sm font-mono-tabular font-semibold text-slate-800">
                    Average: {reviewsData.ratingAverage || 0}/5 ({reviewsData.reviewCount || 0})
                  </span>
                </div>
                {(reviewsData.reviews || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No patient reviews yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {reviewsData.reviews.map((r) => (
                      <div key={r.id} className="py-4 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900">
                            {r.patientName}
                          </span>
                          <span className="text-xs font-mono-tabular text-amber-600 font-semibold">
                            {r.rating}/5
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">Notifications</h2>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch('/notifications/read-all', { method: 'PATCH' });
                      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
                      setUnreadNotifications(0);
                    }}
                    className="text-xs font-medium text-teal-700 hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-sm text-slate-500">No notifications yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <div key={n.id} className="py-3">
                        <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-600">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PROFILE & CREDENTIALS */}
            {activeTab === 'profile' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveProfile}
                  className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      Doctor Profile & Credentials
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Changes to Name, Title, Registration Number, Qualifications, Specialties, or
                      Hospitals require Administrator verification before appearing publicly.
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <ImageWithFallback
                      src={profileForm.profilePhoto}
                      alt={profileForm.name}
                      fallbackTitle={profileForm.name}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200"
                    />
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Doctor Name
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
                        Clinical Title
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.title}
                        onChange={(e) => setProfileForm({ ...profileForm, title: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Registration Number
                      </label>
                      <input
                        type="text"
                        value={profileForm.registrationNumber}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, registrationNumber: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Years Experience
                      </label>
                      <input
                        type="number"
                        value={profileForm.experienceYears}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, experienceYears: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Qualifications (comma separated)
                    </label>
                    <input
                      type="text"
                      value={profileForm.qualifications}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, qualifications: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Chamber Address
                    </label>
                    <input
                      type="text"
                      value={profileForm.chamberAddress}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, chamberAddress: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Biography
                    </label>
                    <textarea
                      rows={3}
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Specialties
                      </label>
                      <div className="border border-slate-200 rounded-lg p-2.5 max-h-36 overflow-y-auto space-y-1 text-xs">
                        {specialties.map((s) => (
                          <label key={s.id} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={profileForm.specialtyIds.includes(s.id)}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...profileForm.specialtyIds, s.id]
                                  : profileForm.specialtyIds.filter((id) => id !== s.id);
                                setProfileForm({ ...profileForm, specialtyIds: next });
                              }}
                            />
                            <span>{s.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Affiliated Hospitals
                      </label>
                      <div className="border border-slate-200 rounded-lg p-2.5 max-h-36 overflow-y-auto space-y-1 text-xs">
                        {hospitals.map((h) => (
                          <label key={h.id} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={profileForm.hospitalIds.includes(h.id)}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...profileForm.hospitalIds, h.id]
                                  : profileForm.hospitalIds.filter((id) => id !== h.id);
                                setProfileForm({ ...profileForm, hospitalIds: next });
                              }}
                            />
                            <span>{h.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Supported Consultation Modes
                    </label>
                    <div className="flex flex-wrap gap-4 text-xs">
                      {[
                        'Instant Telemedicine',
                        'Pre-booked Telemedicine',
                        'In-person / Chamber Visit',
                      ].map((mode) => (
                        <label key={mode} className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={profileForm.consultationTypes.includes(mode)}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...profileForm.consultationTypes, mode]
                                : profileForm.consultationTypes.filter((m) => m !== mode);
                              setProfileForm({ ...profileForm, consultationTypes: next });
                            }}
                          />
                          <span>{mode}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="bg-teal-700 text-white rounded-lg px-5 py-2 text-sm font-medium"
                  >
                    Save Doctor Profile
                  </Button>
                </form>

                <div className="lg:col-span-4 space-y-4">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs">
                    <h3 className="text-sm font-semibold text-slate-900">Verification Record</h3>
                    <p>
                      Status: <strong>{verificationInfo?.status || doctorProfile?.verificationStatus}</strong>
                    </p>
                    <p className="text-slate-600">{verificationInfo?.reviewNote}</p>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await changePassword(pwForm);
                        setPwForm({ currentPassword: '', newPassword: '' });
                        setFeedback({ type: 'success', message: 'Password updated.' });
                      } catch (err) {
                        setFeedback({ type: 'error', message: err.message });
                      }
                    }}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <h3 className="text-sm font-semibold text-slate-900">Change Password</h3>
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
                      placeholder="New Password"
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <Button
                      type="submit"
                      className="w-full bg-slate-900 text-white rounded-lg py-2 text-xs font-medium"
                    >
                      Update Password
                    </Button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Reject / Cancel Reason Modal */}
      {reasonTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleStatusChange(reasonTarget.id, reasonTarget.nextStatus, reasonText);
            }}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {reasonTarget.nextStatus} Appointment
            </h2>
            <textarea
              rows={3}
              required
              placeholder="Provide reason for patient notification..."
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReasonTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <Button type="submit" className="bg-red-700 text-white rounded-lg px-4 py-2 text-xs">
                Confirm {reasonTarget.nextStatus}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Digital Prescription Writer Modal */}
      {rxTargetAppt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreatePrescription}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Write Digital Prescription
                </h2>
                <p className="text-xs text-slate-500">
                  Patient: {rxTargetAppt.bookedForName} · {rxTargetAppt.appointmentDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRxTargetAppt(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <Xmark className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Clinical Diagnosis (Doctor-entered)
              </label>
              <input
                type="text"
                required
                value={rxForm.diagnosis}
                onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
                placeholder="Enter primary clinical diagnosis"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="BP (e.g., 120/80)"
                value={rxForm.bloodPressure}
                onChange={(e) => setRxForm({ ...rxForm, bloodPressure: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Pulse (e.g., 72 bpm)"
                value={rxForm.pulse}
                onChange={(e) => setRxForm({ ...rxForm, pulse: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Temp (e.g., 98.6 F)"
                value={rxForm.temperature}
                onChange={(e) => setRxForm({ ...rxForm, temperature: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Weight (e.g., 65 kg)"
                value={rxForm.weight}
                onChange={(e) => setRxForm({ ...rxForm, weight: e.target.value })}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800">Medications</label>
                <button
                  type="button"
                  onClick={() =>
                    setRxForm({
                      ...rxForm,
                      medications: [
                        ...rxForm.medications,
                        { name: '', dosage: '', frequency: '', duration: '', instructions: '' },
                      ],
                    })
                  }
                  className="text-xs font-medium text-teal-700 hover:underline"
                >
                  + Add Medication
                </button>
              </div>
              {rxForm.medications.map((med, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <input
                    type="text"
                    required
                    placeholder="Medication"
                    value={med.name}
                    onChange={(e) => {
                      const next = [...rxForm.medications];
                      next[idx].name = e.target.value;
                      setRxForm({ ...rxForm, medications: next });
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Dosage"
                    value={med.dosage}
                    onChange={(e) => {
                      const next = [...rxForm.medications];
                      next[idx].dosage = e.target.value;
                      setRxForm({ ...rxForm, medications: next });
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Frequency"
                    value={med.frequency}
                    onChange={(e) => {
                      const next = [...rxForm.medications];
                      next[idx].frequency = e.target.value;
                      setRxForm({ ...rxForm, medications: next });
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Duration"
                    value={med.duration}
                    onChange={(e) => {
                      const next = [...rxForm.medications];
                      next[idx].duration = e.target.value;
                      setRxForm({ ...rxForm, medications: next });
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Instructions"
                    value={med.instructions}
                    onChange={(e) => {
                      const next = [...rxForm.medications];
                      next[idx].instructions = e.target.value;
                      setRxForm({ ...rxForm, medications: next });
                    }}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Recommended Lab Tests (comma separated)
                </label>
                <input
                  type="text"
                  value={rxForm.labTestsText}
                  onChange={(e) => setRxForm({ ...rxForm, labTestsText: e.target.value })}
                  placeholder="CBC, Lipid Profile"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Follow-up Date
                </label>
                <input
                  type="date"
                  value={rxForm.followUpDate}
                  onChange={(e) => setRxForm({ ...rxForm, followUpDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Additional Clinical Notes
              </label>
              <textarea
                rows={2}
                value={rxForm.additionalNotes}
                onChange={(e) => setRxForm({ ...rxForm, additionalNotes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={rxForm.markAppointmentCompleted}
                  onChange={(e) =>
                    setRxForm({ ...rxForm, markAppointmentCompleted: e.target.checked })
                  }
                />
                <span>Mark appointment as Completed</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRxTargetAppt(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <Button type="submit" className="bg-teal-700 text-white rounded-lg px-5 py-2 text-xs">
                  Issue Digital Prescription
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

export default function DoctorDashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 max-w-5xl mx-auto"><LoadingTableSkeleton rows={6} /></div>}>
      <DoctorDashboardContent />
    </Suspense>
  );
}
