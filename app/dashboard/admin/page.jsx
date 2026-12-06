'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Calendar,
  FileText,
  Gear,
  HeartPulse,
  PersonGear,
  PersonPlus,
  Pulse,
  SealCheck,
  ShieldCheck,
  StarFill,
} from '@gravity-ui/icons';
import { Button } from '@heroui/react';
import { useAuth } from '../../../contexts/AuthContext';
import { apiFetch } from '../../../lib/api';
import DashboardShell from '../../../components/layout/DashboardShell';
import {
  ErrorState,
  FeedbackBanner,
  LoadingTableSkeleton,
  StatusLabel,
} from '../../../components/ui/Primitives';

function AdminDashboardContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');

  const [verifications, setVerifications] = useState([]);
  const [decisionNote, setDecisionNote] = useState('');
  const [selectedDoctorForReview, setSelectedDoctorForReview] = useState(null);

  const [hospitals, setHospitals] = useState([]);
  const [hospitalForm, setHospitalForm] = useState({
    name: '',
    type: 'Hospital',
    city: '',
    address: '',
    phone: '',
    email: '',
    description: '',
    departmentsText: '',
    emergencyAvailable: true,
    isActive: true,
  });

  const [specialties, setSpecialties] = useState([]);
  const [specialtyForm, setSpecialtyForm] = useState({
    name: '',
    description: '',
    isPopular: true,
    isActive: true,
  });

  const [appointments, setAppointments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', order: 1 });
  const [newTestimonial, setNewTestimonial] = useState({
    patientName: '',
    context: '',
    quote: '',
    order: 1,
  });
  const [settings, setSettings] = useState({
    platformName: 'Health Care',
    cancellationWindowHours: 2,
    instantConsultationEnabled: true,
  });
  const [auditLogs, setAuditLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login?redirect=/dashboard/admin');
      return;
    }
    if (user.role !== 'admin') {
      router.replace(`/dashboard/${user.role}`);
    }
  }, [user, isLoading, router]);

  const loadAll = useCallback(async () => {
    if (isLoading) return;
    if (!user || user.role !== 'admin') {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    const results = await Promise.allSettled([
      apiFetch('/admin/overview'),
      apiFetch(`/admin/users?q=${encodeURIComponent(userSearch)}&role=${encodeURIComponent(userRoleFilter)}`),
      apiFetch('/admin/verifications'),
      apiFetch('/admin/hospitals'),
      apiFetch('/admin/specialties'),
      apiFetch('/admin/appointments?limit=30'),
      apiFetch('/admin/reviews?limit=30'),
      apiFetch('/admin/content/faqs'),
      apiFetch('/admin/content/testimonials'),
      apiFetch('/admin/settings'),
      apiFetch('/admin/audit-logs?limit=30'),
    ]);

    const [
      ovRes,
      usrRes,
      verRes,
      hospRes,
      specRes,
      apptRes,
      revRes,
      faqRes,
      testRes,
      setRes,
      audRes,
    ] = results;

    if (ovRes.status === 'fulfilled') setOverview(ovRes.value.data);
    if (usrRes.status === 'fulfilled') setUsers(usrRes.value.data || []);
    if (verRes.status === 'fulfilled') setVerifications(verRes.value.data || []);
    if (hospRes.status === 'fulfilled') setHospitals(hospRes.value.data || []);
    if (specRes.status === 'fulfilled') setSpecialties(specRes.value.data || []);
    if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data || []);
    if (revRes.status === 'fulfilled') setReviews(revRes.value.data || []);
    if (faqRes.status === 'fulfilled') setFaqs(faqRes.value.data || []);
    if (testRes.status === 'fulfilled') setTestimonials(testRes.value.data || []);
    if (setRes.status === 'fulfilled' && setRes.value.data) setSettings(setRes.value.data);
    if (audRes.status === 'fulfilled') setAuditLogs(audRes.value.data || []);

    const failedCalls = results.filter((r) => r.status === 'rejected');
    if (failedCalls.length === results.length) {
      setError(failedCalls[0]?.reason?.message || 'Unable to load admin console.');
    } else if (failedCalls.length > 0) {
      setFeedback({
        type: 'error',
        message: failedCalls[0]?.reason?.message || 'Some admin sections could not be loaded.',
      });
    }

    setLoading(false);
  }, [isLoading, user, userSearch, userRoleFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleVerifyDecision = async (doctorProfileId, decision) => {
    try {
      const res = await apiFetch(`/admin/verifications/${doctorProfileId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          decision,
          note:
            decisionNote.trim() ||
            (decision === 'approved'
              ? 'Credentials verified and approved for public booking.'
              : 'Additional credential verification required.'),
        }),
      });
      setFeedback({ type: 'success', message: res.message });
      setDecisionNote('');
      setSelectedDoctorForReview(null);
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    const nextStatus = targetUser.accountStatus === 'active' ? 'deactivated' : 'active';
    try {
      const res = await apiFetch(`/admin/users/${targetUser.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ accountStatus: nextStatus }),
      });
      setFeedback({ type: 'success', message: res.message });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleCreateHospital = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/admin/hospitals', {
        method: 'POST',
        body: JSON.stringify({
          ...hospitalForm,
          departments: hospitalForm.departmentsText
            .split(',')
            .map((d) => d.trim())
            .filter(Boolean),
        }),
      });
      setFeedback({ type: 'success', message: res.message });
      setHospitalForm({
        name: '',
        type: 'Hospital',
        city: '',
        address: '',
        phone: '',
        email: '',
        description: '',
        departmentsText: '',
        emergencyAvailable: true,
        isActive: true,
      });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleCreateSpecialty = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/admin/specialties', {
        method: 'POST',
        body: JSON.stringify(specialtyForm),
      });
      setFeedback({ type: 'success', message: res.message });
      setSpecialtyForm({ name: '', description: '', isPopular: true, isActive: true });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleModerateReview = async (rev) => {
    try {
      const res = await apiFetch(`/admin/reviews/${rev.id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({
          isHidden: !rev.isHidden,
          moderationNote: !rev.isHidden ? 'Hidden by moderator' : 'Restored by moderator',
        }),
      });
      setFeedback({ type: 'success', message: res.message });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleCreateFaq = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/admin/content/faqs', {
        method: 'POST',
        body: JSON.stringify({
          ...newFaq,
          order: Number(newFaq.order) || 1,
          isActive: true,
        }),
      });
      setFeedback({ type: 'success', message: res.message || 'FAQ added.' });
      setNewFaq({ question: '', answer: '', order: 1 });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleCreateTestimonial = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/admin/content/testimonials', {
        method: 'POST',
        body: JSON.stringify({
          ...newTestimonial,
          order: Number(newTestimonial.order) || 1,
          isActive: true,
        }),
      });
      setFeedback({ type: 'success', message: res.message || 'Testimonial added.' });
      setNewTestimonial({ patientName: '', context: '', quote: '', order: 1 });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setFeedback({ type: 'success', message: res.message });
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

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 p-8 max-w-5xl mx-auto">
        <LoadingTableSkeleton rows={4} />
      </div>
    );
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: Pulse },
    {
      id: 'verifications',
      label: 'Doctor Verifications',
      icon: SealCheck,
      badge: overview?.pendingVerifications || 0,
    },
    { id: 'users', label: 'Users', icon: PersonPlus },
    { id: 'hospitals', label: 'Hospitals', icon: ShieldCheck },
    { id: 'specialties', label: 'Specialties', icon: HeartPulse },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'reviews', label: 'Reviews', icon: StarFill },
    { id: 'content', label: 'Content CMS', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Gear },
    { id: 'audit', label: 'Audit Logs', icon: PersonGear },
  ];

  return (
    <DashboardShell
      title="Platform Administration"
      roleLabel="Administrator"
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
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Users', value: overview?.totalUsers ?? 0 },
                  { label: 'Patients', value: overview?.totalPatients ?? 0 },
                  { label: 'Doctors', value: overview?.totalDoctors ?? 0 },
                  { label: 'Pending Verifications', value: overview?.pendingVerifications ?? 0 },
                  { label: 'Approved Doctors', value: overview?.approvedDoctors ?? 0 },
                  { label: 'Partner Hospitals', value: overview?.totalHospitals ?? 0 },
                  { label: 'Total Appointments', value: overview?.totalAppointments ?? 0 },
                  { label: 'Completed Visits', value: overview?.completedAppointments ?? 0 },
                  { label: 'Cancelled Visits', value: overview?.cancelledAppointments ?? 0 },
                  { label: 'Paid Revenue', value: `BDT ${overview?.totalRevenue ?? 0}` },
                ].map((k) => (
                  <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">{k.label}</p>
                    <p className="text-xl font-bold text-slate-900 font-mono-tabular mt-1">
                      {k.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* DOCTOR VERIFICATIONS */}
            {activeTab === 'verifications' && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Doctor Verification Queue ({verifications.length})
                </h2>
                <div className="space-y-3">
                  {verifications.map((doc) => (
                    <div
                      key={doc.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold text-slate-900">{doc.name}</h3>
                            <StatusLabel status={doc.verificationStatus} />
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {doc.title} · Reg: {doc.registrationNumber || 'Not provided'} ·{' '}
                            {(doc.qualifications || []).join(', ')}
                          </p>
                          {doc.pendingProfileChanges && (
                            <p className="text-xs text-amber-800 mt-1">
                              Pending profile change request awaiting review.
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDoctorForReview(doc)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium"
                          >
                            Review Details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyDecision(doc.id, 'approved')}
                            className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyDecision(doc.id, 'rejected')}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                      {selectedDoctorForReview?.id === doc.id && (
                        <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                          <p>
                            <strong>Email:</strong> {doc.email} · <strong>Experience:</strong>{' '}
                            {doc.experienceYears} yrs · <strong>Chamber:</strong>{' '}
                            {doc.chamberAddress || 'N/A'}
                          </p>
                          <input
                            type="text"
                            placeholder="Review note or rejection reason..."
                            value={decisionNote}
                            onChange={(e) => setDecisionNote(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleVerifyDecision(doc.id, 'info_requested')}
                              className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 font-medium"
                            >
                              Request Additional Info
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* USERS */}
            {activeTab === 'users' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-slate-900">User Directory</h2>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Search name or email"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">All Roles</option>
                      <option value="patient">Patient</option>
                      <option value="doctor">Doctor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Email</th>
                        <th className="py-2 pr-4">Role</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 pr-4 font-medium text-slate-900">{u.name}</td>
                          <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                          <td className="py-2.5 pr-4 capitalize">{u.role}</td>
                          <td className="py-2.5 pr-4">
                            <StatusLabel status={u.accountStatus || 'active'} />
                          </td>
                          <td className="py-2.5">
                            {u.id !== user.id && (
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                className="text-xs font-medium text-teal-700 hover:underline"
                              >
                                {u.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
{/* HOSPITALS */}
            {activeTab === 'hospitals' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleCreateHospital}
                  className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                >
                  <h2 className="text-base font-semibold text-slate-900">Add Hospital / Clinic</h2>
                  <input
                    type="text"
                    required
                    placeholder="Hospital Name"
                    value={hospitalForm.name}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={hospitalForm.type}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, type: e.target.value })}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Hospital">Hospital</option>
                      <option value="Clinic">Clinic</option>
                      <option value="Medical Center">Medical Center</option>
                      <option value="Diagnostic Center">Diagnostic Center</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={hospitalForm.city}
                      onChange={(e) => setHospitalForm({ ...hospitalForm, city: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Street Address"
                    value={hospitalForm.address}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Phone"
                    value={hospitalForm.phone}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="email"
                    placeholder="Email (optional)"
                    value={hospitalForm.email}
                    onChange={(e) => setHospitalForm({ ...hospitalForm, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Departments (comma separated)"
                    value={hospitalForm.departmentsText}
                    onChange={(e) =>
                      setHospitalForm({ ...hospitalForm, departmentsText: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Facility description"
                    value={hospitalForm.description}
                    onChange={(e) =>
                      setHospitalForm({ ...hospitalForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <Button type="submit" className="w-full bg-teal-700 text-white rounded-lg py-2 text-sm">
                    Create Hospital
                  </Button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {hospitals.map((h) => (
                    <div
                      key={h.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{h.name}</h3>
                        <p className="text-xs text-slate-500">
                          {h.type} · {h.city} · {h.address}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await apiFetch(`/admin/hospitals/${h.id}`, { method: 'DELETE' });
                            loadAll();
                          } catch (err) {
                            setFeedback({ type: 'error', message: err.message });
                          }
                        }}
                        className="text-xs text-red-700 font-medium"
                      >
                        Deactivate
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SPECIALTIES */}
            {activeTab === 'specialties' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleCreateSpecialty}
                  className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                >
                  <h2 className="text-base font-semibold text-slate-900">Add Specialty</h2>
                  <input
                    type="text"
                    required
                    placeholder="Specialty Name"
                    value={specialtyForm.name}
                    onChange={(e) => setSpecialtyForm({ ...specialtyForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Specialty description"
                    value={specialtyForm.description}
                    onChange={(e) =>
                      setSpecialtyForm({ ...specialtyForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <Button type="submit" className="w-full bg-teal-700 text-white rounded-lg py-2 text-sm">
                    Create Specialty
                  </Button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {specialties.map((s) => (
                    <div
                      key={s.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">{s.name}</h3>
                        <p className="text-xs text-slate-500">{s.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await apiFetch(`/admin/specialties/${s.id}`, { method: 'DELETE' });
                            loadAll();
                          } catch (err) {
                            setFeedback({ type: 'error', message: err.message });
                          }
                        }}
                        className="text-xs text-red-700 font-medium"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* APPOINTMENTS */}
            {activeTab === 'appointments' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Recent Appointments ({appointments.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-4">Code</th>
                        <th className="py-2 pr-4">Patient</th>
                        <th className="py-2 pr-4">Doctor</th>
                        <th className="py-2 pr-4">Date & Slot</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2">Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {appointments.map((a) => (
                        <tr key={a.id || a._id}>
                          <td className="py-2.5 pr-4 font-mono-tabular">{a.bookingCode}</td>
                          <td className="py-2.5 pr-4">{a.patientName}</td>
                          <td className="py-2.5 pr-4">{a.doctorName}</td>
                          <td className="py-2.5 pr-4">
                            {a.appointmentDate} · {a.slotTime}
                          </td>
                          <td className="py-2.5 pr-4">
                            <StatusLabel status={a.status} />
                          </td>
                          <td className="py-2.5 font-mono-tabular">BDT {a.fee ?? 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REVIEWS */}
            {activeTab === 'reviews' && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  Patient Reviews ({reviews.length})
                </h2>
                {reviews.map((rev) => {
                  const commentText =
                    typeof rev.comment === 'string'
                      ? rev.comment
                      : rev.comment
                        ? JSON.stringify(rev.comment)
                        : '';
                  return (
                    <div
                      key={rev.id || rev._id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {typeof rev.patientName === 'string' ? rev.patientName : 'Patient'}
                          </span>
                          <span className="text-xs text-amber-700 font-medium">
                            ★ {rev.rating}/5
                          </span>
                          {rev.isHidden && <StatusLabel status="hidden" />}
                        </div>
                        <p className="text-xs text-slate-500">
                          Doctor: {typeof rev.doctorName === 'string' ? rev.doctorName : 'Doctor'}
                        </p>
                        <p className="text-xs text-slate-700">{commentText}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleModerateReview(rev)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium self-start"
                      >
                        {rev.isHidden ? 'Restore Review' : 'Hide Review'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* CONTENT CMS */}
            {activeTab === 'content' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-slate-900">FAQs ({faqs.length})</h2>
                  <form onSubmit={handleCreateFaq} className="space-y-2.5">
                    <input
                      type="text"
                      required
                      placeholder="Question"
                      value={newFaq.question}
                      onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <textarea
                      rows={2}
                      required
                      placeholder="Answer"
                      value={newFaq.answer}
                      onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <Button type="submit" className="bg-teal-700 text-white rounded-lg px-4 py-1.5 text-xs">
                      Add FAQ
                    </Button>
                  </form>
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {faqs.map((f) => (
                      <div key={f.id || f._id} className="p-3 rounded-lg bg-slate-50 text-xs space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-slate-900">{f.question}</p>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await apiFetch(`/admin/content/faqs/${f.id || f._id}`, {
                                  method: 'DELETE',
                                });
                                loadAll();
                              } catch (err) {
                                setFeedback({ type: 'error', message: err.message });
                              }
                            }}
                            className="text-red-700 font-medium shrink-0"
                          >
                            Delete
                          </button>
                        </div>
                        <p className="text-slate-600">{f.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    Testimonials ({testimonials.length})
                  </h2>
                  <form onSubmit={handleCreateTestimonial} className="space-y-2.5">
                    <input
                      type="text"
                      required
                      placeholder="Patient Name"
                      value={newTestimonial.patientName}
                      onChange={(e) =>
                        setNewTestimonial({ ...newTestimonial, patientName: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Context (e.g. Cardiology Patient, Dhaka)"
                      value={newTestimonial.context}
                      onChange={(e) =>
                        setNewTestimonial({ ...newTestimonial, context: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <textarea
                      rows={2}
                      required
                      placeholder="Quote"
                      value={newTestimonial.quote}
                      onChange={(e) =>
                        setNewTestimonial({ ...newTestimonial, quote: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <Button type="submit" className="bg-teal-700 text-white rounded-lg px-4 py-1.5 text-xs">
                      Add Testimonial
                    </Button>
                  </form>
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {testimonials.map((t) => (
                      <div key={t.id || t._id} className="p-3 rounded-lg bg-slate-50 text-xs space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-slate-900">
                            {t.patientName} · <span className="font-normal text-slate-500">{t.context}</span>
                          </p>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await apiFetch(`/admin/content/testimonials/${t.id || t._id}`, {
                                  method: 'DELETE',
                                });
                                loadAll();
                              } catch (err) {
                                setFeedback({ type: 'error', message: err.message });
                              }
                            }}
                            className="text-red-700 font-medium shrink-0"
                          >
                            Delete
                          </button>
                        </div>
                        <p className="text-slate-600">{t.quote}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SETTINGS */}
            {activeTab === 'settings' && (
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-slate-200 rounded-xl p-6 max-w-xl space-y-4"
              >
                <h2 className="text-lg font-semibold text-slate-900">Platform Settings</h2>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Platform Name</label>
                  <input
                    type="text"
                    value={settings.platformName || ''}
                    onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">
                    Cancellation Window (Hours)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settings.cancellationWindowHours ?? 2}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        cancellationWindowHours: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.instantConsultationEnabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        instantConsultationEnabled: e.target.checked,
                      })
                    }
                  />
                  Enable Instant Telemedicine Consultations
                </label>
                <Button type="submit" className="bg-teal-700 text-white rounded-lg px-4 py-2 text-sm">
                  Save Settings
                </Button>
              </form>
            )}

            {/* AUDIT LOGS */}
            {activeTab === 'audit' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Audit Logs ({auditLogs.length})
                </h2>
                <div className="space-y-2 text-xs">
                  {auditLogs.map((log, idx) => {
                    const actionText =
                      typeof (log.action || log.type) === 'string'
                        ? log.action || log.type
                        : 'Audit Event';

                    let detailsText = '';
                    if (log.details) {
                      if (typeof log.details === 'string' || typeof log.details === 'number') {
                        detailsText = String(log.details);
                      } else if (typeof log.details === 'object') {
                        detailsText =
                          log.details.moderationNote ||
                          log.details.note ||
                          log.details.message ||
                          JSON.stringify(log.details);
                      }
                    }

                    return (
                      <div
                        key={log.id || log._id || idx}
                        className="p-3 rounded-lg bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-semibold text-slate-900">{actionText}</span>
                          {detailsText && (
                            <span className="text-slate-600"> — {detailsText}</span>
                          )}
                        </div>
                        <span className="text-slate-400 font-mono-tabular">
                          {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-8 max-w-5xl mx-auto">
          <LoadingTableSkeleton rows={6} />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}