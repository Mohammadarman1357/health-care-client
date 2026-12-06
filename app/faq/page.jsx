'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';
import { ErrorState, LoadingTableSkeleton } from '../../components/ui/Primitives';

export default function FaqPage() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/content/home')
      .then((res) => setFaqs(res.data?.faqs || []))
      .catch((err) => setError(err.message || 'Unable to load FAQs.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Answers regarding doctor verification, appointment rules, telemedicine, and prescriptions.
          </p>
        </div>

        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <LoadingTableSkeleton rows={5} />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {faqs.map((faq) => (
              <div key={faq.id} className="p-6 space-y-2">
                <h2 className="text-base font-semibold text-slate-900">{faq.question}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
