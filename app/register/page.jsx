'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@heroui/react';
import { useAuth } from '../../contexts/AuthContext';
import { apiFetch } from '../../lib/api';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';
import { FeedbackBanner } from '../../components/ui/Primitives';

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get('role') === 'doctor' ? 'doctor' : 'patient';

  const { user, signUp, refreshSession } = useAuth();
  const [role, setRole] = useState(initialRole);
  const [specialties, setSpecialties] = useState([]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Doctor credential fields
  const [title, setTitle] = useState('Consultant Physician');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [qualifications, setQualifications] = useState('MBBS');
  const [specialtyId, setSpecialtyId] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [consultationFee, setConsultationFee] = useState('800');
  const [chamberAddress, setChamberAddress] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      router.replace(
        user.role === 'doctor'
          ? '/dashboard/doctor'
          : user.role === 'admin'
            ? '/dashboard/admin'
            : '/dashboard/patient'
      );
    }
  }, [user, router]);

  useEffect(() => {
    apiFetch('/specialties')
      .then((res) => setSpecialties(res.data || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const createdUser = await signUp({ name, email, password, role, phone });

      if (role === 'doctor') {
        await apiFetch('/doctors/me/profile', {
          method: 'PUT',
          body: JSON.stringify({
            name: name.trim(),
            title: title.trim(),
            registrationNumber: registrationNumber.trim(),
            qualifications: qualifications
              .split(',')
              .map((q) => q.trim())
              .filter(Boolean),
            specialtyIds: specialtyId ? [specialtyId] : [],
            experienceYears: Number(experienceYears || 0),
            consultationFee: Number(consultationFee || 800),
            chamberAddress: chamberAddress.trim(),
            consultationTypes: ['Pre-booked Telemedicine', 'In-person / Chamber Visit'],
          }),
        });
        await refreshSession();
      }

      router.push(createdUser?.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create Your Health Care Account</h1>
          <p className="text-sm text-slate-600 mt-1">
            Register as a patient to book care or as a licensed doctor for credential review.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setRole('patient')}
            className={`py-2 text-sm font-medium rounded-md transition-colors ${
              role === 'patient'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Patient Account
          </button>
          <button
            type="button"
            onClick={() => setRole('doctor')}
            className={`py-2 text-sm font-medium rounded-md transition-colors ${
              role === 'doctor'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Doctor Registration
          </button>
        </div>

        {role === 'doctor' && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-900">
            Doctor accounts enter a <strong>Pending Verification</strong> state upon registration.
            An administrator must verify your credentials before your profile appears for public
            booking.
          </div>
        )}

        <FeedbackBanner type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'doctor' ? 'Dr. Full Name' : 'Your Full Name'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1700-000000"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          {role === 'doctor' && (
            <div className="pt-3 border-t border-slate-200 space-y-4">
              <p className="text-xs font-semibold text-slate-800">
                Professional Credentials for Verification
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Clinical Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Consultant Cardiologist"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Medical Registration Number
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="e.g., BMDC-A-12345"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Primary Specialty
                  </label>
                  <select
                    required
                    value={specialtyId}
                    onChange={(e) => setSpecialtyId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Select Specialty</option>
                    {specialties.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Qualifications (comma separated)
                  </label>
                  <input
                    type="text"
                    required
                    value={qualifications}
                    onChange={(e) => setQualifications(e.target.value)}
                    placeholder="MBBS, FCPS"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Years Experience
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Consultation Fee (BDT)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Chamber Address
                  </label>
                  <input
                    type="text"
                    value={chamberAddress}
                    onChange={(e) => setChamberAddress(e.target.value)}
                    placeholder="Hospital / City"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          <Button
            type="submit"
            isDisabled={submitting}
            className="w-full bg-teal-700 hover:bg-teal-800 text-white rounded-lg py-2.5 text-sm font-medium"
          >
            {submitting
              ? 'Creating Account...'
              : role === 'doctor'
                ? 'Submit Doctor Registration'
                : 'Create Patient Account'}
          </Button>
        </form>

        <p className="text-xs text-center text-slate-600">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm text-slate-500">Loading...</div>}>
        <RegisterFormContent />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
