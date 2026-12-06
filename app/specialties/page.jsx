'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, HeartPulse } from '@gravity-ui/icons';
import { apiFetch } from '../../lib/api';
import SiteHeader from '../../components/layout/SiteHeader';
import SiteFooter from '../../components/layout/SiteFooter';
import { ErrorState, LoadingCardsSkeleton } from '../../components/ui/Primitives';

export default function SpecialtiesPage() {
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/specialties')
      .then((res) => setSpecialties(res.data || []))
      .catch((err) => setError(err.message || 'Unable to load specialties.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Medical Specialties</h1>
          <p className="text-sm text-slate-600 mt-1">
            Select a clinical department to explore verified specialists and open appointment slots.
          </p>
        </div>

        {error ? (
          <ErrorState message={error} />
        ) : loading ? (
          <LoadingCardsSkeleton count={8} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {specialties.map((spec) => (
              <Link
                key={spec.id}
                href={`/doctors?specialty=${spec.slug}`}
                className="bg-white border border-slate-200 rounded-xl p-6 hover:border-teal-600 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <HeartPulse className="w-5 h-5 text-teal-700" />
                  <h2 className="text-base font-semibold text-slate-900">{spec.name}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{spec.description}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-mono-tabular text-slate-500">
                    {spec.doctorCount || 0} verified doctors
                  </span>
                  <span className="text-teal-700 font-medium inline-flex items-center gap-1">
                    <span>Browse</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
