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

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect');
  const { user, signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [needsAdminClaim, setNeedsAdminClaim] = useState(false);
  const [claimForm, setClaimForm] = useState({ name: '', email: '', password: '' });
  const [claimMessage, setClaimMessage] = useState('');

  useEffect(() => {
    if (user) {
      const dest =
        redirectTarget ||
        (user.role === 'admin'
          ? '/dashboard/admin'
          : user.role === 'doctor'
            ? '/dashboard/doctor'
            : '/dashboard/patient');
      router.replace(dest);
    }
  }, [user, redirectTarget, router]);

  useEffect(() => {
    apiFetch('/users/admin-status')
      .then((res) => setNeedsAdminClaim(!res.data?.hasAdmin))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedInUser = await signIn({ email, password });
      const dest =
        redirectTarget ||
        (signedInUser?.role === 'admin'
          ? '/dashboard/admin'
          : signedInUser?.role === 'doctor'
            ? '/dashboard/doctor'
            : '/dashboard/patient');
      router.push(dest);
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminClaim = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch('/users/claim-admin', {
        method: 'POST',
        body: JSON.stringify(claimForm),
      });
      setClaimMessage(res.message);
      setNeedsAdminClaim(false);
      setEmail(claimForm.email);
      setPassword(claimForm.password);
    } catch (err) {
      setError(err.message || 'Unable to create administrator.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('CareDemo2026!');
  };

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Sign In to Health Care</h1>
            <p className="text-sm text-slate-600 mt-1">
              Access your patient records, doctor schedule, or admin console.
            </p>
          </div>

          <FeedbackBanner type="error" message={error} onClose={() => setError('')} />
          <FeedbackBanner
            type="success"
            message={claimMessage}
            onClose={() => setClaimMessage('')}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
                  Password
                </label>
                <Link href="/forgot-password" className="text-xs text-teal-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>

            <Button
              type="submit"
              isDisabled={submitting}
              className="w-full bg-teal-700 hover:bg-teal-800 text-white rounded-lg py-2.5 text-sm font-medium"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {process.env.NODE_ENV !== 'production' && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <p className="text-xs font-medium text-slate-500">
                Development Quick-Fill (Seeded Roles):
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('patient@healthcare.demo')}
                  className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-700 font-medium"
                >
                  Patient
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('doctor@healthcare.demo')}
                  className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-700 font-medium"
                >
                  Doctor
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('admin@healthcare.demo')}
                  className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-700 font-medium"
                >
                  Admin
                </button>
              </div>
            </div>
          )}

          <p className="text-xs text-center text-slate-600">
            New to Health Care?{' '}
            <Link href="/register" className="font-semibold text-teal-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        {needsAdminClaim && (
          <div className="bg-white border border-slate-300 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                First-Run Administrator Setup
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                No administrator exists in this database yet. Claim the initial admin account below.
              </p>
            </div>
            <form onSubmit={handleAdminClaim} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Administrator Name"
                value={claimForm.name}
                onChange={(e) => setClaimForm({ ...claimForm, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="email"
                required
                placeholder="Admin Email"
                value={claimForm.email}
                onChange={(e) => setClaimForm({ ...claimForm, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Password (min 8 chars)"
                value={claimForm.password}
                onChange={(e) => setClaimForm({ ...claimForm, password: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <Button
                type="submit"
                isDisabled={submitting}
                className="w-full bg-slate-900 text-white rounded-lg py-2 text-sm font-medium"
              >
                Create Initial Admin
              </Button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm text-slate-500">Loading...</div>}>
        <LoginFormContent />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
