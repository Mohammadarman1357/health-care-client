'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@heroui/react';
import { useAuth } from '../../contexts/AuthContext';
import { apiFetch } from '../../lib/api';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';
import { FeedbackBanner } from '../../components/ui/Primitives';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [emailConfigured, setEmailConfigured] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    apiFetch('/health')
      .then((res) => setEmailConfigured(Boolean(res.integrations?.emailConfigured)))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      await requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setFeedback({
        type: 'success',
        message: emailConfigured
          ? 'If an account matches this email, a password reset link has been sent.'
          : 'Reset request logged, but outbound SMTP email delivery is not configured yet (SMTP_HOST, SMTP_USER, SMTP_PASS in health-care-server/.env).',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Unable to process request.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reset Your Password</h1>
            <p className="text-sm text-slate-600 mt-1">
              Enter your registered email address to receive a recovery link.
            </p>
          </div>

          {!emailConfigured && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
              Email delivery requires SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) in{' '}
              <code>health-care-server/.env</code>.
            </div>
          )}

          <FeedbackBanner
            type={feedback.type}
            message={feedback.message}
            onClose={() => setFeedback({ type: '', message: '' })}
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
            </div>
            <Button
              type="submit"
              isDisabled={submitting}
              className="w-full bg-teal-700 hover:bg-teal-800 text-white rounded-lg py-2.5 text-sm font-medium"
            >
              {submitting ? 'Submitting...' : 'Send Reset Link'}
            </Button>
          </form>

          <p className="text-xs text-center text-slate-600">
            <Link href="/login" className="text-teal-700 font-medium hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
